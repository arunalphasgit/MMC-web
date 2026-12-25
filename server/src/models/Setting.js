import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    businessName: { type: String, default: 'MMC Healthy Oats Foods', maxlength: 100 },
    currency: { type: String, enum: ['INR', 'USD', 'EUR', 'GBP', 'AED'], default: 'INR' },
    expenseCategories: {
      type: [String],
      default: ['Raw Oats & Ingredients', 'Packaging', 'Delivery', 'Other'],
    },
    lowStockNotify: { type: Boolean, default: true },
    contactEmail: { type: String, maxlength: 120 },
  },
  { timestamps: true }
);

const Setting = mongoose.model('Setting', schema);

export const getSettings = async () => (await Setting.findOne()) || (await Setting.create({}));

export default Setting;