export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; this.expose = true; }
}
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
export const ok = (res, data = null, message = 'OK', status = 200) =>
  res.status(status).json({ success: true, message, data, requestId: res.req.id });

// Money is rounded to 2 decimals and must be a finite number.
export const round2 = (n) => {
  const x = Number(n);
  if (!Number.isFinite(x)) throw new HttpError(400, 'Invalid amount');
  return Math.round((x + Number.EPSILON) * 100) / 100;
};

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const searchFilter = (q, fields) => {
  const text = String(q || '').slice(0, 50).trim();
  return text ? { $or: fields.map((f) => ({ [f]: new RegExp(escapeRegex(text), 'i') })) } : {};
};

export const parseSort = (s, allowed, fallback) => {
  if (!s || typeof s !== 'string') return fallback;
  const desc = s.startsWith('-');
  const f = desc ? s.slice(1) : s;
  return allowed.includes(f) ? { [f]: desc ? -1 : 1 } : fallback;
};

export const dateRange = (req) => {
  const out = {};
  const from = req.query.from && new Date(req.query.from);
  const to = req.query.to && new Date(req.query.to);
  if (from && !isNaN(from)) out.$gte = from;
  if (to && !isNaN(to)) { to.setHours(23, 59, 59, 999); out.$lte = to; }
  return Object.keys(out).length ? out : null;
};

export const paginate = async (Model, filter, req, { sort = { createdAt: -1 }, populate, select } = {}) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
  let q = Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit);
  if (populate) q = q.populate(populate);
  if (select) q = q.select(select);
  const [items, total] = await Promise.all([q.lean(), Model.countDocuments(filter)]);
  return { items, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
};
