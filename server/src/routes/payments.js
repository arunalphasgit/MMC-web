import express from 'express';
import { z } from 'zod';
import Payment from '../models/Payment.js';
import Sale from '../models/Sale.js';
import { protect, can } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, HttpError, ok, paginate, parseSort, dateRange, round2 } from '../utils/helpers.js';
import { syncSale } from '../utils/sales.js';
import { audit } from '../utils/audit.js';

const router = express.Router();
router.use(protect);

const schema = z.object({
  saleId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a sale'),
  amount: z.number({ invalid_type_error: 'Amount must be a number' }).min(0.01, 'Amount must be more than 0').max(1e9),
  method: z.enum(['cash', 'upi', 'card', 'bank', 'other']).default('cash'),
  date: z.coerce.date().optional(),
  // Safety: we never want card / account numbers stored here.
  reference: z.string().trim().max(100).refine((v) => !/\d{12,}/.test(v.replace(/[\s-]/g, '')), 'Do not enter card or account numbers').optional(),
});

router.get('/', can('payments', 'read'), asyncHandler(async (req, res) => {
  const filter = {};
  for (const f of ['method', 'status']) if (typeof req.query[f] === 'string' && req.query[f]) filter[f] = req.query[f];
  if (typeof req.query.sale === 'string' && /^[a-f\d]{24}$/i.test(req.query.sale)) filter.sale = req.query.sale;
  const range = dateRange(req); if (range) filter.date = range;
  ok(res, await paginate(Payment, filter, req, { sort: parseSort(req.query.sort, ['date', 'amount'], { date: -1, createdAt: -1 }), populate: { path: 'sale', select: 'invoiceNo customerName total' } }));
}));

router.post('/', can('payments', 'create'), validate(schema), asyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.body.saleId);
  if (!sale || sale.status !== 'active') throw new HttpError(400, 'Sale not found or cancelled');
  const due = round2(sale.total - sale.paidAmount);
  const amount = round2(req.body.amount);
  if (amount > due) throw new HttpError(400, `Amount is more than the balance due (${due})`);
  const p = await Payment.create({ sale: sale._id, amount, method: req.body.method, date: req.body.date, reference: req.body.reference, createdBy: req.user._id });
  const updated = await syncSale(sale._id);
  await audit(req, { action: 'payments.create', module: 'payments', details: { invoiceNo: sale.invoiceNo, amount } });
  ok(res, { payment: p, sale: updated }, 'Payment recorded', 201);
}));

// Payments are never deleted (accounting trail). A wrong payment is voided and the sale is recalculated.
router.patch('/:id/void', can('payments', 'delete'), asyncHandler(async (req, res) => {
  const p = await Payment.findById(req.params.id);
  if (!p || p.status !== 'valid') throw new HttpError(404, 'Valid payment not found');
  p.status = 'void'; await p.save();
  await syncSale(p.sale);
  await audit(req, { action: 'payments.void', module: 'payments', details: { id: p._id, amount: p.amount } });
  ok(res, p, 'Payment voided');
}));

export default router;
