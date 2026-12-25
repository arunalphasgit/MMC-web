import Audit from '../models/Audit.js';

// Never throws: a failed audit write must not break the user's request. Never pass passwords/tokens in details.
export const audit = async (req, { action, module, details, user }) => {
  try {
    const u = user || req.user;
    await Audit.create({ user: u?._id, userName: u?.name, action, module, details, ip: req.ip, requestId: req.id });
  } catch (e) { console.error('Audit write failed:', e.message); }
};
