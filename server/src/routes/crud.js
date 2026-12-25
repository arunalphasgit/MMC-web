import express from 'express';
import { protect, can } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, HttpError, ok, paginate, searchFilter, parseSort, dateRange } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';

// Reusable CRUD router (used by Products and Expenses). Every route checks login + permission + validation.
export function crudRouter({ Model, module, schema, search = [], filterFields = [], sortable = [], dateField, label }) {
  const r = express.Router();
  r.use(protect);

  r.get('/', can(module, 'read'), asyncHandler(async (req, res) => {
    const filter = { ...searchFilter(req.query.q, search) };
    for (const f of filterFields) if (typeof req.query[f] === 'string' && req.query[f]) filter[f] = req.query[f];
    const range = dateField && dateRange(req);
    if (range) filter[dateField] = range;
    ok(res, await paginate(Model, filter, req, { sort: parseSort(req.query.sort, sortable, { createdAt: -1 }) }));
  }));

  r.get('/:id', can(module, 'read'), asyncHandler(async (req, res) => {
    const doc = await Model.findById(req.params.id);
    if (!doc) throw new HttpError(404, `${label} not found`);
    ok(res, doc);
  }));

  r.post('/', can(module, 'create'), validate(schema), asyncHandler(async (req, res) => {
    const doc = await Model.create({ ...req.body, createdBy: req.user._id });
    await audit(req, { action: `${module}.create`, module, details: { id: doc._id } });
    ok(res, doc, `${label} created`, 201);
  }));

  r.put('/:id', can(module, 'update'), validate(schema.partial()), asyncHandler(async (req, res) => {
    const doc = await Model.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
    if (!doc) throw new HttpError(404, `${label} not found`);
    await audit(req, { action: `${module}.update`, module, details: { id: doc._id, fields: Object.keys(req.body) } });
    ok(res, doc, `${label} updated`);
  }));

  r.delete('/:id', can(module, 'delete'), asyncHandler(async (req, res) => {
    const doc = await Model.findByIdAndDelete(req.params.id);
    if (!doc) throw new HttpError(404, `${label} not found`);
    await audit(req, { action: `${module}.delete`, module, details: { id: doc._id } });
    ok(res, null, `${label} deleted`);
  }));

  return r;
}
