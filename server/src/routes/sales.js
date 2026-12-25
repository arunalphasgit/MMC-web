import express from 'express';
import { z } from 'zod';
import Sale from '../models/Sale.js';
import Product from '../models/Product.js';
import { protect, can } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, HttpError, ok, paginate, searchFilter, parseSort, dateRange, round2 } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';

const router = express.Router();
router.use(protect);

const item = z.object({
  productId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid product').optional(),
  name: z.string().trim().min(1).max(100).optional(),
  qty: z.number().int('Quantity must be a whole number').positive().max(100000),
  price: z.number().min(0).max(1e9).optional(),
});
const createSchema = z.object({
  customerName: z.string().trim().min(1, 'Customer name is required').max(100),
  date: z.coerce.date().optional(),
  items: z.array(item).min(1, 'Add at least one item').max(50),
  discount: z.number().min(0).max(1e9).default(0),
  notes: z.string().trim().max(500).optional(),
});
const editSchema = z.object({ customerName: z.string().trim().min(1).max(100), date: z.coerce.date(), notes: z.string().trim().max(500) }).partial();

router.get('/', can('sales', 'read'), asyncHandler(async (req, res) => {
  const filter = { ...searchFilter(req.query.q, ['invoiceNo', 'customerName']) };
  for (const f of ['status', 'paymentStatus']) if (typeof req.query[f] === 'string' && req.query[f]) filter[f] = req.query[f];
  if (req.query.open === '1') { filter.status = 'active'; filter.paymentStatus = { $in: ['pending', 'partial'] }; }
  const range = dateRange(req); if (range) filter.date = range;
  ok(res, await paginate(Sale, filter, req, { sort: parseSort(req.query.sort, ['date', 'total', 'customerName'], { date: -1, createdAt: -1 }) }));
}));

router.get('/:id', can('sales', 'read'), asyncHandler(async (req, res) => {
  const s = await Sale.findById(req.params.id);
  if (!s) throw new HttpError(404, 'Sale not found');
  ok(res, s);
}));

router.post('/', can('sales', 'create'), validate(createSchema), asyncHandler(async (req, res) => {
  const body = req.body;
  const items = [];
  for (const it of body.items) {
    let name = it.name, price = it.price, product = null;
    if (it.productId) {
      product = await Product.findById(it.productId);
      if (!product || !product.active) throw new HttpError(400, 'A selected product was not found or is inactive');
      name = product.name; price = price ?? product.price;
    }
    if (!name || price === undefined) throw new HttpError(400, 'Every item needs a name and a price');
    items.push({ product: product?._id, name, qty: it.qty, price: round2(price) });
  }
  const subtotal = round2(items.reduce((s, i) => s + i.qty * i.price, 0));
  if (body.discount > subtotal) throw new HttpError(400, 'Discount cannot be more than the subtotal');
  const total = round2(subtotal - body.discount);

  // Reduce stock atomically ("only if enough stock"). If anything fails, put the stock back.
  const done = [];
  try {
    for (const i of items.filter((x) => x.product)) {
      const r = await Product.updateOne({ _id: i.product, stock: { $gte: i.qty } }, { $inc: { stock: -i.qty } });
      if (!r.modifiedCount) throw new HttpError(409, `Not enough stock for "${i.name}"`);
      done.push(i);
    }
    const invoiceNo = `INV-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 36 ** 2).toString(36).toUpperCase().padStart(2, '0')}`;
    const sale = await Sale.create({ invoiceNo, customerName: body.customerName, date: body.date, items, subtotal, discount: body.discount, total, notes: body.notes, createdBy: req.user._id });
    await audit(req, { action: 'sales.create', module: 'sales', details: { invoiceNo, total } });
    ok(res, sale, 'Sale created', 201);
  } catch (e) {
    for (const i of done) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } });
    throw e;
  }
}));

// Items/prices are locked after creation (keeps stock + payments correct). To change them: cancel and create a new sale.
router.put('/:id', can('sales', 'update'), validate(editSchema), asyncHandler(async (req, res) => {
  const s = await Sale.findOneAndUpdate({ _id: req.params.id, status: 'active' }, { $set: req.body }, { new: true, runValidators: true });
  if (!s) throw new HttpError(404, 'Active sale not found');
  await audit(req, { action: 'sales.update', module: 'sales', details: { invoiceNo: s.invoiceNo } });
  ok(res, s, 'Sale updated');
}));

router.patch('/:id/cancel', can('sales', 'delete'), asyncHandler(async (req, res) => {
  const s = await Sale.findById(req.params.id);
  if (!s || s.status !== 'active') throw new HttpError(404, 'Active sale not found');
  if (s.paidAmount > 0) throw new HttpError(400, 'Void the payments of this sale before cancelling it');
  s.status = 'cancelled'; await s.save();
  for (const i of s.items.filter((x) => x.product)) await Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } });
  await audit(req, { action: 'sales.cancel', module: 'sales', details: { invoiceNo: s.invoiceNo } });
  ok(res, s, 'Sale cancelled and stock restored');
}));

export default router;
