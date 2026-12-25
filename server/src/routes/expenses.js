import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import Expense from '../models/Expense.js';
import { crudRouter } from './crud.js';
import { can } from '../middleware/auth.js';
import { asyncHandler, HttpError, ok } from '../utils/helpers.js';
import { receiptUpload, UPLOAD_DIR } from '../utils/upload.js';
import { audit } from '../utils/audit.js';

const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(120),
  category: z.string().trim().min(1, 'Category is required').max(60),
  amount: z.number({ invalid_type_error: 'Amount must be a number' }).min(0.01, 'Amount must be more than 0').max(1e9),
  date: z.coerce.date().optional(),
  vendor: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});

const router = crudRouter({ Model: Expense, module: 'expenses', schema, label: 'Expense', search: ['title', 'vendor', 'category'], filterFields: ['category'], sortable: ['date', 'amount', 'title'], dateField: 'date' });

// Receipt upload (JPG/PNG/PDF, max 3 MB). Stored with a random name, served only to logged-in users with permission.
router.post('/:id/receipt', can('expenses', 'create'), (req, res, next) => receiptUpload(req, res, next), asyncHandler(async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a file to upload');
  const exp = await Expense.findById(req.params.id);
  if (!exp) { fs.unlink(req.file.path, () => {}); throw new HttpError(404, 'Expense not found'); }
  if (exp.receipt) fs.unlink(path.join(UPLOAD_DIR, path.basename(exp.receipt)), () => {});
  exp.receipt = req.file.filename; await exp.save();
  await audit(req, { action: 'expenses.receipt_upload', module: 'expenses', details: { id: exp._id } });
  ok(res, exp, 'Receipt uploaded');
}));

router.get('/:id/receipt', can('expenses', 'read'), asyncHandler(async (req, res) => {
  const exp = await Expense.findById(req.params.id);
  if (!exp?.receipt) throw new HttpError(404, 'No receipt');
  res.sendFile(path.join(UPLOAD_DIR, path.basename(exp.receipt))); // basename blocks path traversal
}));

export default router;
