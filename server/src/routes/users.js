import express from 'express';
import { z } from 'zod';
import User from '../models/User.js';
import { asyncHandler, HttpError, ok, paginate, searchFilter } from '../utils/helpers.js';
import { validate } from '../middleware/validate.js';
import { protect, can } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';

const router = express.Router();
router.use(protect, can('users', 'read'));

router.get('/', asyncHandler(async (req, res) => {
  const filter = { ...searchFilter(req.query.q, ['name', 'email']) };
  if (typeof req.query.status === 'string' && req.query.status) filter.status = req.query.status;
  ok(res, await paginate(User, filter, req, { select: '-failedLogins -lockUntil -tokenVersion' }));
}));

// Loads target user and applies the safety rules shared by status / role changes.
const target = async (req) => {
  const u = await User.findById(req.params.id);
  if (!u) throw new HttpError(404, 'User not found');
  if (u._id.equals(req.user._id)) throw new HttpError(400, 'You cannot change your own account here');
  if (u.role === 'superadmin') throw new HttpError(403, 'The Super Admin account cannot be changed');
  if (u.role === 'admin' && req.user.role !== 'superadmin') throw new HttpError(403, 'Only the Super Admin can manage administrators');
  return u;
};

router.patch('/:id/status', can('users', 'update'), validate(z.object({ status: z.enum(['active', 'rejected', 'suspended']) })), asyncHandler(async (req, res) => {
  const u = await target(req);
  const { status } = req.body;
  if (status === 'rejected' && u.status !== 'pending') throw new HttpError(400, 'Only pending requests can be rejected');
  if (status === 'suspended' && u.status !== 'active') throw new HttpError(400, 'Only active users can be suspended');
  u.status = status;
  if (status === 'active') u.approvedBy = req.user._id;
  if (status !== 'active') u.tokenVersion += 1; // kills existing sessions immediately
  await u.save();
  await audit(req, { action: `users.${status}`, module: 'users', details: { target: u.email } });
  ok(res, u, `User ${status}`);
}));

router.patch('/:id/role', can('users', 'update'), validate(z.object({ role: z.enum(['admin', 'manager', 'staff', 'viewer']) })), asyncHandler(async (req, res) => {
  const u = await target(req);
  if (req.body.role === 'admin' && req.user.role !== 'superadmin') throw new HttpError(403, 'Only the Super Admin can create administrators');
  const old = u.role;
  u.role = req.body.role; u.tokenVersion += 1;
  await u.save();
  await audit(req, { action: 'users.role_change', module: 'users', details: { target: u.email, from: old, to: u.role } });
  ok(res, u, 'Role updated');
}));

export default router;
