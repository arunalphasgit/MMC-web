// npm run seed        -> creates the first Super Admin (only if none exists) + default settings
// npm run seed:demo   -> also adds sample products, sales, payments and expenses
import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Sale from '../models/Sale.js';
import Payment from '../models/Payment.js';
import Expense from '../models/Expense.js';
import { getSettings } from '../models/Setting.js';
import { syncSale } from '../utils/sales.js';

const {
  MONGO_URI,
  SUPER_ADMIN_NAME = 'Super Admin',
  SUPER_ADMIN_EMAIL,
  SUPER_ADMIN_PASSWORD,
} = process.env;

const strong = (p) =>
  p &&
  p.length >= 10 &&
  /[a-z]/.test(p) &&
  /[A-Z]/.test(p) &&
  /\d/.test(p) &&
  /[^A-Za-z0-9]/.test(p);

if (!MONGO_URI || !SUPER_ADMIN_EMAIL || !strong(SUPER_ADMIN_PASSWORD)) {
  console.error(
    'Set MONGO_URI, SUPER_ADMIN_EMAIL and a STRONG SUPER_ADMIN_PASSWORD (10+ chars, upper, lower, number, symbol) in .env'
  );
  process.exit(1);
}

await mongoose.connect(MONGO_URI);
await getSettings();

let admin = await User.findOne({ role: 'superadmin' });
if (admin) {
  console.log('Super Admin already exists:', admin.email);
} else {
  admin = await User.create({
    name: SUPER_ADMIN_NAME,
    email: SUPER_ADMIN_EMAIL,
    password: SUPER_ADMIN_PASSWORD,
    role: 'superadmin',
    status: 'active',
  });
  console.log('Super Admin created:', admin.email, '(change the password after first login)');
}

if (process.argv.includes('--demo') && !(await Product.countDocuments())) {
  const prods = await Product.insertMany([
    { name: 'Millet Health Mix 500g', sku: 'MHM-500', category: 'Food', price: 220, cost: 140, stock: 40, lowStockThreshold: 10 },
    { name: 'Ragi Cookies Pack', sku: 'RGC-001', category: 'Food', price: 120, cost: 70, stock: 6, lowStockThreshold: 10 },
    { name: 'Cold Pressed Oil 1L', sku: 'CPO-1L', category: 'Grocery', price: 450, cost: 330, stock: 25, lowStockThreshold: 8 },
    { name: 'Jaggery Powder 1kg', sku: 'JGP-1K', category: 'Grocery', price: 180, cost: 120, stock: 3, lowStockThreshold: 5 },
  ]);

  const names = ['Ravi Stores', 'Annam Mess', 'Priya', 'Kumar Traders', 'Lakshmi Foods', 'Selva'];
  for (let m = 5; m >= 0; m--) {
    for (let k = 0; k < 3; k++) {
      const p = prods[(m + k) % prods.length];
      const qty = 2 + k;
      const date = new Date();
      date.setMonth(date.getMonth() - m);
      date.setDate(5 + k * 7);

      const sale = await Sale.create({
        invoiceNo: `INV-DEMO${m}${k}`,
        customerName: names[(m + k) % names.length],
        date,
        items: [{ product: p._id, name: p.name, qty, price: p.price }],
        subtotal: p.price * qty,
        total: p.price * qty,
        createdBy: admin._id,
      });

      if (k < 2) {
        await Payment.create({
          sale: sale._id,
          amount: k === 0 ? sale.total : Math.round(sale.total / 2),
          method: k ? 'upi' : 'cash',
          date,
          createdBy: admin._id,
        });
        await syncSale(sale._id);
      }
    }

    const date = new Date();
    date.setMonth(date.getMonth() - m);
    date.setDate(10);

    await Expense.insertMany([
      { title: 'Shop rent', category: 'Rent', amount: 8000, date, createdBy: admin._id },
      { title: 'Packing material', category: 'Raw Material', amount: 1500 + m * 200, date, vendor: 'Sri Packers', createdBy: admin._id },
    ]);
  }
  console.log('Demo data added');
}

await mongoose.disconnect();