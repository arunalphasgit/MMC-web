import express from 'express';
import Sale from '../models/Sale.js';
import Payment from '../models/Payment.js';
import Expense from '../models/Expense.js';
import Product from '../models/Product.js';
import Audit from '../models/Audit.js';
import { protect, can } from '../middleware/auth.js';
import { asyncHandler, ok, round2 } from '../utils/helpers.js';
import { hasPerm } from '../config/permissions.js';

const router = express.Router();
const TZ = 'Asia/Kolkata';
const sum = (rows) => round2(rows[0]?.t || 0);

// Builds the last 6 months labels and fills missing months with 0.
const series = (rows) => {
  const out = [];
  const d = new Date(); d.setDate(1);
  for (let i = 5; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    const hit = rows.find((r) => r._id.y === x.getFullYear() && r._id.m === x.getMonth() + 1);
    out.push({ label: x.toLocaleString('en-IN', { month: 'short', year: '2-digit' }), total: round2(hit?.total || 0) });
  }
  return out;
};

router.get('/', protect, can('dashboard', 'read'), asyncHandler(async (req, res) => {
  const since = new Date(); since.setMonth(since.getMonth() - 5); since.setDate(1); since.setHours(0, 0, 0, 0);
  const monthly = (Model, match) => Model.aggregate([
    { $match: { ...match, date: { $gte: since } } },
    { $group: { _id: { y: { $year: { date: '$date', timezone: TZ } }, m: { $month: { date: '$date', timezone: TZ } } }, total: { $sum: match.status === 'active' ? '$total' : '$amount' } } },
  ]);

  const [salesAgg, recvAgg, pendAgg, expAgg, mSales, mExp, recentSales, recentPays, lowStock] = await Promise.all([
    Sale.aggregate([{ $match: { status: 'active' } }, { $group: { _id: null, t: { $sum: '$total' } } }]),
    Payment.aggregate([{ $match: { status: 'valid' } }, { $group: { _id: null, t: { $sum: '$amount' } } }]),
    Sale.aggregate([{ $match: { status: 'active' } }, { $group: { _id: null, t: { $sum: { $subtract: ['$total', '$paidAmount'] } } } }]),
    Expense.aggregate([{ $group: { _id: null, t: { $sum: '$amount' } } }]),
    monthly(Sale, { status: 'active' }),
    monthly(Expense, {}),
    Sale.find({ status: 'active' }).sort({ date: -1 }).limit(5).lean(),
    Payment.find({ status: 'valid' }).sort({ date: -1 }).limit(5).populate('sale', 'invoiceNo customerName').lean(),
    Product.find({ active: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } }).sort({ stock: 1 }).limit(8).select('name sku stock lowStockThreshold').lean(),
  ]);

  const recent = [
    ...recentSales.map((s) => ({ type: 'sale', title: s.customerName, ref: s.invoiceNo, amount: s.total, date: s.date })),
    ...recentPays.map((p) => ({ type: 'payment', title: p.sale?.customerName || 'Payment', ref: p.sale?.invoiceNo, amount: p.amount, date: p.date })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);

  const data = {
    totals: {
      sales: sum(salesAgg), received: sum(recvAgg), pending: sum(pendAgg), expenses: sum(expAgg),
      balance: round2(sum(recvAgg) - sum(expAgg)),
    },
    monthlySales: series(mSales), monthlyExpenses: series(mExp), recent, lowStock,
    activity: hasPerm(req.user.role, 'audit', 'read') ? await Audit.find().sort({ createdAt: -1 }).limit(8).select('userName action module createdAt').lean() : null,
  };
  ok(res, data);
}));

export default router;
