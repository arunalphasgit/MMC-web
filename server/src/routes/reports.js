import express from 'express';
import PDFDocument from 'pdfkit';
import Sale from '../models/Sale.js';
import Payment from '../models/Payment.js';
import Expense from '../models/Expense.js';
import { getSettings } from '../models/Setting.js';
import { protect, can } from '../middleware/auth.js';
import { asyncHandler, HttpError, ok, round2 } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';

const router = express.Router();

const rangeFor = (period) => {
  const to = new Date(); const from = new Date(); from.setHours(0, 0, 0, 0);
  if (period === 'weekly') from.setDate(from.getDate() - 6);
  if (period === 'monthly') from.setDate(1);
  if (period === 'yearly') from.setMonth(0, 1);
  return { from, to };
};

// CSV injection guard: cells starting with = + - @ are prefixed so Excel does not run them as formulas.
const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };

async function build(period) {
  const { from, to } = rangeFor(period);
  const [sales, payAgg, expByCat] = await Promise.all([
    Sale.find({ status: 'active', date: { $gte: from, $lte: to } }).sort({ date: 1 }).lean(),
    Payment.aggregate([{ $match: { status: 'valid', date: { $gte: from, $lte: to } } }, { $group: { _id: null, t: { $sum: '$amount' } } }]),
    Expense.aggregate([{ $match: { date: { $gte: from, $lte: to } } }, { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { total: -1 } }]),
  ]);
  const salesTotal = round2(sales.reduce((s, x) => s + x.total, 0));
  const pending = round2(sales.reduce((s, x) => s + (x.total - x.paidAmount), 0));
  const expenses = round2(expByCat.reduce((s, x) => s + x.total, 0));
  const received = round2(payAgg[0]?.t || 0);
  return {
    period, from, to,
    summary: { salesCount: sales.length, salesTotal, received, pending, expenses, profit: round2(salesTotal - expenses), cashBalance: round2(received - expenses) },
    expensesByCategory: expByCat.map((e) => ({ category: e._id, total: round2(e.total), count: e.count })),
    sales: sales.map((s) => ({ invoiceNo: s.invoiceNo, date: s.date, customerName: s.customerName, total: s.total, paidAmount: s.paidAmount, paymentStatus: s.paymentStatus })),
  };
}

router.get('/', protect, can('reports', 'read'), asyncHandler(async (req, res) => {
  const period = ['daily', 'weekly', 'monthly', 'yearly'].includes(req.query.period) ? req.query.period : 'monthly';
  const format = ['json', 'csv', 'pdf'].includes(req.query.format) ? req.query.format : 'json';
  const r = await build(period);
  if (format === 'json') return ok(res, r);

  await audit(req, { action: 'reports.export', module: 'reports', details: { period, format } });
  const { currency, businessName } = await getSettings();
  const d = (x) => new Date(x).toLocaleDateString('en-IN');
  const file = `mmc-${period}-report`;

  if (format === 'csv') {
    const rows = [
      ['MMC Report', period, `${d(r.from)} - ${d(r.to)}`], [],
      ['Sales total', r.summary.salesTotal], ['Payments received', r.summary.received], ['Pending', r.summary.pending],
      ['Expenses', r.summary.expenses], ['Profit (sales - expenses)', r.summary.profit], [],
      ['Invoice', 'Date', 'Customer', 'Total', 'Paid', 'Status'],
      ...r.sales.map((s) => [s.invoiceNo, d(s.date), s.customerName, s.total, s.paidAmount, s.paymentStatus]), [],
      ['Expense category', 'Total', 'Count'], ...r.expensesByCategory.map((e) => [e.category, e.total, e.count]),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${file}.csv"`);
    return res.send('\uFEFF' + rows.map((row) => row.map(cell).join(',')).join('\n'));
  }

  // PDF
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${file}.pdf"`);
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  doc.pipe(res);
  const money = (n) => `${currency} ${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  doc.fontSize(20).fillColor('#3E2A1E').text(businessName);
  doc.fontSize(12).fillColor('#8B5E3C').text(`${period.toUpperCase()} REPORT  |  ${d(r.from)} - ${d(r.to)}`).moveDown();
  doc.fillColor('#000').fontSize(11);
  [['Sales', r.summary.salesTotal], ['Payments received', r.summary.received], ['Pending payments', r.summary.pending], ['Expenses', r.summary.expenses], ['Profit / Loss (sales - expenses)', r.summary.profit]]
    .forEach(([k, v]) => doc.text(`${k}: ${money(v)}`));
  doc.moveDown().fontSize(13).fillColor('#3E2A1E').text('Expenses by category').fontSize(10).fillColor('#000');
  r.expensesByCategory.forEach((e) => doc.text(`${e.category}: ${money(e.total)} (${e.count})`));
  doc.moveDown().fontSize(13).fillColor('#3E2A1E').text('Sales').fontSize(9).fillColor('#000');
  r.sales.slice(0, 200).forEach((s) => doc.text(`${s.invoiceNo}  ${d(s.date)}  ${s.customerName}  ${money(s.total)}  paid ${money(s.paidAmount)}  [${s.paymentStatus}]`));
  doc.end();
}));

export default router;
