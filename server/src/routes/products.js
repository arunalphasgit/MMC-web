import fs from 'fs';
import path from 'path';
import express from 'express';
import { z } from 'zod';
import { protect, can } from '../middleware/auth.js';
import { asyncHandler, HttpError, ok, escapeRegex } from '../utils/helpers.js';
import { imageUpload, UPLOAD_DIR } from '../utils/upload.js';
import { audit } from '../utils/audit.js';
import Product from '../models/Product.js';
import { crudRouter } from './crud.js';

const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  sku: z.string().trim().min(1, 'SKU is required').max(40).transform((s) => s.toUpperCase()),
  category: z.string().trim().max(60).default('General'),
  price: z.number({ invalid_type_error: 'Price must be a number' }).min(0).max(1e9),
  cost: z.number().min(0).max(1e9).default(0),
  stock: z.number().int('Stock must be a whole number').min(0).max(1e9).default(0),
  lowStockThreshold: z.number().int().min(0).max(1e6).default(5),
  active: z.boolean().default(true),
  description: z.string().trim().max(500).optional(),
});

const router = express.Router();

// Block two products with the same name in one category (checked on create and on rename).
const noDuplicate = asyncHandler(async (req, _res, next) => {
  const current = req.params.id ? await Product.findById(req.params.id) : null;
  const name = String(req.body.name ?? current?.name ?? '').trim();
  const category = String(req.body.category ?? current?.category ?? 'General').trim();
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  if (!name || (current && same(name, current.name) && same(category, current.category))) return next();
  const exact = (s) => new RegExp(`^${escapeRegex(s)}$`, 'i');
  if (await Product.exists({ name: exact(name), category: exact(category), _id: { $ne: current?._id } }))
    throw new HttpError(409, `"${name}" already exists in ${category}`);
  next();
});
router.post('/', protect, can('products', 'create'), noDuplicate);
router.put('/:id', protect, can('products', 'update'), noDuplicate);

router.post('/:id/image', protect, can('products', 'update'), (req, res, next) => imageUpload(req, res, next), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose an image to upload');
  const p = await Product.findById(req.params.id);
  if (!p) { fs.unlink(req.file.path, () => {}); throw new HttpError(404, 'Product not found'); }
  if (p.image) fs.unlink(path.join(UPLOAD_DIR, path.basename(p.image)), () => {});
  p.image = req.file.filename; await p.save();
  await audit(req, { action: 'products.image_upload', module: 'products', details: { id: p._id } });
  ok(res, p, 'Image uploaded');
}));

router.get('/:id/image', protect, can('products', 'read'), asyncHandler(async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p?.image) throw new HttpError(404, 'No image');
  res.set('Cross-Origin-Resource-Policy', 'same-site');
  res.sendFile(path.join(UPLOAD_DIR, path.basename(p.image)));
}));

router.use(crudRouter({ Model: Product, module: 'products', schema, label: 'Product', search: ['name', 'sku', 'category'], filterFields: ['category'], sortable: ['name', 'price', 'stock', 'createdAt'] }));

export default router;
