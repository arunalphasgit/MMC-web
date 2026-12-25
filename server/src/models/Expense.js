import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, trim: true, maxlength: 60 },
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, default: Date.now },
  vendor: { type: String, maxlength: 100 },
  notes: { type: String, maxlength: 500 },
  receipt: { type: String }, // random file name on disk, only served through an authenticated route
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
schema.index({ date: -1 });
export default mongoose.model('Expense', schema);
