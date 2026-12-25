import mongoose from 'mongoose';
const item = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  name: { type: String, required: true },
  qty: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true, min: 0 },
}, { _id: false });
const schema = new mongoose.Schema({
  invoiceNo: { type: String, unique: true, required: true },
  customerName: { type: String, required: true, trim: true, maxlength: 100 },
  date: { type: Date, default: Date.now },
  items: { type: [item], validate: (v) => v.length > 0 },
  subtotal: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 },
  paidAmount: { type: Number, default: 0, min: 0 },
  paymentStatus: { type: String, enum: ['pending', 'partial', 'paid'], default: 'pending' },
  status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
  notes: { type: String, maxlength: 500 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
schema.index({ date: -1 });
export default mongoose.model('Sale', schema);
