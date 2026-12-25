import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 40 },
  category: { type: String, default: 'General', trim: true, maxlength: 60 },
  price: { type: Number, required: true, min: 0 },
  cost: { type: Number, default: 0, min: 0 },
  stock: { type: Number, default: 0, min: 0 },
  lowStockThreshold: { type: Number, default: 5, min: 0 },
  description: { type: String, default: '', trim: true, maxlength: 500 },
  image: { type: String },
  active: { type: Boolean, default: true },
}, { timestamps: true });
export default mongoose.model('Product', schema);
