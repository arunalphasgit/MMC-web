import mongoose from 'mongoose';
import Payment from '../models/Payment.js';
import Sale from '../models/Sale.js';
import { round2 } from './helpers.js';

// Recalculate paid amount + paymentStatus of a sale from its VALID payments (single source of truth).
export const syncSale = async (saleId) => {
  const [agg] = await Payment.aggregate([
    { $match: { sale: new mongoose.Types.ObjectId(String(saleId)), status: 'valid' } },
    { $group: { _id: null, t: { $sum: '$amount' } } },
  ]);
  const sale = await Sale.findById(saleId);
  const paid = round2(agg?.t || 0);
  sale.paidAmount = paid;
  sale.paymentStatus = paid <= 0 ? 'pending' : paid >= sale.total ? 'paid' : 'partial';
  await sale.save();
  return sale;
};
