import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  sale: { type: mongoose.Schema.Types.ObjectId, ref: 'Sale', required: true, index: true },
  amount: { type: Number, required: true, min: 0.01 },
  method: { type: String, enum: ['cash', 'upi', 'card', 'bank', 'other'], default: 'cash' },
  date: { type: Date, default: Date.now },
  reference: { type: String, maxlength: 100 },
  status: { type: String, enum: ['valid', 'void'], default: 'valid' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
export default mongoose.model('Payment', schema);
