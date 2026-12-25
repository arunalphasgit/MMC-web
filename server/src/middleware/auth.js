import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { HttpError, asyncHandler } from "../utils/helpers.js";
import { hasPerm } from "../config/permissions.js";

// protect = "must be logged in AND account must be active"
export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;
  const token = bearerToken || req.cookies?.mmc_token;

  if (!token) throw new HttpError(401, "Please log in");
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    throw new HttpError(401, "Session expired. Please log in again");
  }
  const user = await User.findById(payload.id);
  if (!user || user.status !== "active" || user.tokenVersion !== payload.tv)
    throw new HttpError(401, "Session is no longer valid");
  req.user = user;
  next();
});

// can('sales','create') = "role must be allowed to create sales"
export const can = (module, action) => (req, _res, next) =>
  hasPerm(req.user.role, module, action)
    ? next()
    : next(new HttpError(403, "You do not have permission for this action"));
