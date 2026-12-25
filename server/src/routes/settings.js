import express from 'express';
import { z } from 'zod';
import Setting, { getSettings } from '../models/Setting.js';
import { protect, can } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, ok } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';

const router = express.Router();
router.use(protect);

// Any logged-in user needs the currency, business name and categories to use the app.
router.get('/public', asyncHandler(async (_req, res) => {
  const s = await getSettings();
  ok(res, { businessName: s.businessName, currency: s.currency, expenseCategories: s.expenseCategories });
}));

router.get('/', can('settings', 'read'), asyncHandler(async (_req, res) => ok(res, await getSettings())));

const schema = z.object({
  businessName: z.string().trim().min(1).max(100),
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP', 'AED']),
  expenseCategories: z.array(z.string().trim().min(1).max(40)).min(1).max(30),
  lowStockNotify: z.boolean(),
  contactEmail: z.string().trim().email().max(120).or(z.literal('')),
}).partial();

router.put('/', can('settings', 'update'), validate(schema), asyncHandler(async (req, res) => {
  const s = await getSettings();
  const updated = await Setting.findByIdAndUpdate(s._id, { $set: req.body }, { new: true, runValidators: true });
  await audit(req, { action: 'settings.update', module: 'settings', details: { fields: Object.keys(req.body) } });
  ok(res, updated, 'Settings saved');
}));

export default router;
