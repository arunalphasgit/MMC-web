import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: String,
  action: { type: String, required: true },
  module: String,
  details: mongoose.Schema.Types.Mixed,
  ip: String,
  requestId: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

// Audit records are append-only: the app blocks every update / delete operation.
const block = function () { throw new Error('Audit records are immutable'); };
['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndDelete', 'findOneAndReplace', 'replaceOne', 'deleteMany']
  .forEach((op) => schema.pre(op, block));
schema.pre('deleteOne', { document: true, query: true }, block);
schema.pre('save', function () { if (!this.isNew) throw new Error('Audit records are immutable'); });

export default mongoose.model('Audit', schema);
