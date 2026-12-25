import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import User from "../models/User.js";
import { asyncHandler, HttpError, ok } from "../utils/helpers.js";
import { validate } from "../middleware/validate.js";
import { protect } from "../middleware/auth.js";
import { audit } from "../utils/audit.js";
import { permissionsFor } from "../config/permissions.js";

const router = express.Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Please try again in 15 minutes.",
  },
});

const password = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(72)
  .regex(/[a-z]/, "Password needs a lowercase letter")
  .regex(/[A-Z]/, "Password needs an uppercase letter")
  .regex(/\d/, "Password needs a number")
  .regex(/[^A-Za-z0-9]/, "Password needs a symbol");
const email = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email")
  .max(120);

const cookieOpts = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 8 * 3600 * 1000,
  path: "/",
};
const sign = (u) =>
  jwt.sign({ id: u._id, tv: u.tokenVersion }, process.env.JWT_SECRET, {
    expiresIn: "8h",
    algorithm: "HS256",
  });
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 12); // keeps login time similar for unknown emails

router.post(
  "/register",
  limiter,
  validate(
    z.object({ name: z.string().trim().min(2).max(80), email, password }),
  ),
  asyncHandler(async (req, res) => {
    const { name, email: mail, password: pw } = req.body;
    if (await User.exists({ email: mail }))
      throw new HttpError(409, "This email is already registered");
    // role and status are forced here. Public registration can NEVER create an admin.
    const user = await User.create({
      name,
      email: mail,
      password: pw,
      role: "viewer",
      status: "pending",
    });
    await audit(req, {
      action: "auth.register",
      module: "users",
      details: { email: mail },
      user,
    });
    ok(
      res,
      null,
      "Registration received. An administrator must approve your account before you can log in.",
      201,
    );
  }),
);

router.post(
  "/login",
  limiter,
  validate(z.object({ email, password: z.string().min(1).max(72) })),
  asyncHandler(async (req, res) => {
    const { email: mail, password: pw } = req.body;
    const user = await User.findOne({ email: mail }).select("+password");
    const bad = new HttpError(401, "Invalid email or password");
    if (!user) {
      await bcrypt.compare(pw, DUMMY_HASH);
      throw bad;
    }
    if (user.lockUntil && user.lockUntil > Date.now())
      throw new HttpError(423, "Account temporarily locked. Try again later.");
    if (!(await bcrypt.compare(pw, user.password))) {
      user.failedLogins += 1;
      if (user.failedLogins >= 5) {
        user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
        user.failedLogins = 0;
      }
      await user.save();
      await audit(req, {
        action: "auth.login_failed",
        module: "users",
        details: { email: mail },
        user,
      });
      throw bad;
    }
    const msg = {
      pending: "Your account is waiting for admin approval.",
      rejected: "Your registration was not approved.",
      suspended: "Your account is suspended. Contact an administrator.",
    }[user.status];
    if (msg) throw new HttpError(403, msg);
    user.failedLogins = 0;
    user.lockUntil = undefined;
    user.lastLoginAt = new Date();
    await user.save();
    res.cookie("mmc_token", sign(user), cookieOpts);
    await audit(req, { action: "auth.login", module: "users", user });
    ok(res, { user, permissions: permissionsFor(user.role) }, "Logged in");
  }),
);

router.post(
  "/logout",
  asyncHandler(async (req, res) => {
    res.clearCookie("mmc_token", { ...cookieOpts, maxAge: undefined });
    ok(res, null, "Logged out");
  }),
);

router.get("/me", protect, (req, res) =>
  ok(res, { user: req.user, permissions: permissionsFor(req.user.role) }),
);

router.post(
  "/change-password",
  protect,
  validate(z.object({ current: z.string().min(1).max(72), password })),
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("+password");
    if (!(await bcrypt.compare(req.body.current, user.password)))
      throw new HttpError(400, "Current password is wrong");
    user.password = req.body.password;
    user.tokenVersion += 1; // logs out all other sessions
    await user.save();
    res.cookie("mmc_token", sign(user), cookieOpts);
    await audit(req, { action: "auth.change_password", module: "users" });
    ok(res, null, "Password changed");
  }),
);

router.post(
  "/forgot-password",
  limiter,
  validate(z.object({ email })),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({
      email: req.body.email,
      status: "active",
    });
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      user.resetTokenHash = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
      user.resetExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
      // TODO (Phase 9): send this link by email with nodemailer. Until an email service is configured,
      // the link is printed in the SERVER console in development only.
      if (process.env.NODE_ENV !== "production")
        console.log(
          `\n[DEV] Password reset link: ${process.env.CLIENT_URL}/login?token=${token}\n`,
        );
      await audit(req, {
        action: "auth.forgot_password",
        module: "users",
        user,
      });
    }
    ok(
      res,
      null,
      "If that email is registered and active, a reset link has been sent.",
    ); // same answer either way
  }),
);

router.post(
  "/reset-password",
  limiter,
  validate(z.object({ token: z.string().length(64), password })),
  asyncHandler(async (req, res) => {
    const hash = crypto
      .createHash("sha256")
      .update(req.body.token)
      .digest("hex");
    const user = await User.findOne({
      resetTokenHash: hash,
      resetExpires: { $gt: new Date() },
    }).select("+resetTokenHash +resetExpires");
    if (!user) throw new HttpError(400, "Reset link is invalid or expired");
    user.password = req.body.password;
    user.tokenVersion += 1;
    user.resetTokenHash = undefined;
    user.resetExpires = undefined;
    user.failedLogins = 0;
    user.lockUntil = undefined;
    await user.save();
    await audit(req, { action: "auth.reset_password", module: "users", user });
    ok(res, null, "Password updated. You can log in now.");
  }),
);

export default router;
