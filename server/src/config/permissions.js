// Role -> module -> allowed actions. The BACKEND checks this on every request.
const ALL = ['read', 'create', 'update', 'delete'];
const RW = ['read', 'create', 'update'];
const R = ['read'];

export const MODULES = ['dashboard', 'sales', 'payments', 'expenses', 'products', 'reports', 'users', 'audit', 'settings'];

export const PERMS = {
  superadmin: '*',
  admin: '*',
  manager: { dashboard: R, sales: ALL, payments: ALL, expenses: ALL, products: ALL, reports: R },
  staff: { dashboard: R, sales: RW, payments: ['read', 'create'], expenses: ['read', 'create'], products: R },
  viewer: { dashboard: R, sales: R, payments: R, expenses: R, products: R, reports: R },
};

export const hasPerm = (role, module, action) => {
  const p = PERMS[role];
  if (p === '*') return true;
  return Boolean(p?.[module]?.includes(action));
};

export const permissionsFor = (role) =>
  Object.fromEntries(MODULES.map((m) => [m, ['read', 'create', 'update', 'delete'].filter((a) => hasPerm(role, m, a))]));
