import { ZodError } from 'zod';

export const notFound = (req, res) =>
  res.status(404).json({ success: false, message: 'Route not found', requestId: req.id });

// One place that turns every error into a safe, consistent JSON response.
// Stack traces and internals are only written to the server log, never sent to the user.
export const errorHandler = (err, req, res, _next) => {
  let status = err.status || 500;
  let message = err.expose ? err.message : 'Something went wrong. Please try again.';
  let details;

  if (err instanceof ZodError) {
    status = 400;
    message = err.issues[0]?.message || 'Invalid input';
    details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  } else if (err.type === 'entity.parse.failed') { status = 400; message = 'Invalid JSON body'; }
  else if (err.type === 'entity.too.large') { status = 413; message = 'Request too large'; }
  else if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors)[0]?.message || 'Invalid data'; }
  else if (err.name === 'CastError') { status = 400; message = 'Invalid id or value'; }
  else if (err.code === 11000) { status = 409; message = `Duplicate value for ${Object.keys(err.keyPattern || {})[0] || 'field'}`; }
  else if (err.name === 'MulterError') { status = 400; message = err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 3 MB)' : 'Upload failed'; }

  if (status >= 500) console.error(`[${req.id}]`, err);
  res.status(status).json({ success: false, message, details, requestId: req.id });
};
