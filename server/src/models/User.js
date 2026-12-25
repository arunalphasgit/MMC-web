import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['superadmin', 'admin', 'manager', 'staff', 'viewer'], default: 'viewer' },
  status: { type: String, enum: ['pending', 'active', 'rejected', 'suspended'], default: 'pending' },
  failedLogins: { type: Number, default: 0 },
  lockUntil: Date,
  tokenVersion: { type: Number, default: 0 },
  resetTokenHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },
  lastLoginAt: Date,
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

schema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});

schema.methods.toJSON = function () {
  const o = this.toObject();
  for (const k of ['password', 'resetTokenHash', 'resetExpires', 'failedLogins', 'lockUntil', 'tokenVersion', '__v']) delete o[k];
  return o;
};

export default mongoose.model('User', schema);
