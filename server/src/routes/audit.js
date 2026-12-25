import express from 'express';
import Audit from '../models/Audit.js';
import { protect, can } from '../middleware/auth.js';
import { asyncHandler, ok, paginate, searchFilter } from '../utils/helpers.js';

const router = express.Router();
// Read-only API: there is intentionally NO create/update/delete endpoint for audit logs.
router.get('/', protect, can('audit', 'read'), asyncHandler(async (req, res) => {
  const filter = { ...searchFilter(req.query.q, ['action', 'userName']) };
  if (typeof req.query.module === 'string' && req.query.module) filter.module = req.query.module;
  ok(res, await paginate(Audit, filter, req, { select: '-__v' }));
}));
export default router;
