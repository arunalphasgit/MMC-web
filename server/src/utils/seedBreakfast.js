import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { escapeRegex } from './helpers.js';

const DEFAULTS = [
  ['Classic Morning Oats', 119], ['Classic Power Oats', 139], ['Nutri Sandwich', 69],
  ['Orea Delight Oats', 139], ['Pina Colada', 139],
];

// Runs only once per database, so products you delete or edit later are never re-added.
export async function seedBreakfast() {
  const flags = mongoose.connection.collection('migrations');
  if (await flags.findOne({ _id: 'breakfast-defaults-v1' })) return;
  for (const [i, [name, price]] of DEFAULTS.entries()) {
    if (await Product.exists({ name: new RegExp(`^${escapeRegex(name)}$`, 'i'), category: 'Breakfast' })) continue;
    await Product.updateOne({ sku: `BF-00${i + 1}` }, { $setOnInsert: { name, price, category: 'Breakfast', stock: 50, active: true } }, { upsert: true });
  }
  await flags.updateOne({ _id: 'breakfast-defaults-v1' }, { $set: { at: new Date() } }, { upsert: true });
}
