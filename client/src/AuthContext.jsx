import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [perms, setPerms] = useState({});
  const [settings, setSettings] = useState({ businessName: 'MMC', currency: 'INR', expenseCategories: [] });
  const [loading, setLoading] = useState(true);

  const loadSettings = useCallback(async () => {
    try { const { data } = await api.get('/settings/public'); setSettings(data.data); } catch { /* keep defaults */ }
  }, []);

  const start = useCallback(async (payload) => {
    setUser(payload.user); setPerms(payload.permissions); await loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    api.get('/auth/me').then(({ data }) => start(data.data)).catch(() => {}).finally(() => setLoading(false));
    const out = () => { setUser(null); setPerms({}); };
    window.addEventListener('mmc:unauthorized', out);
    return () => window.removeEventListener('mmc:unauthorized', out);
  }, [start]);

  const login = async (email, password) => { const { data } = await api.post('/auth/login', { email, password }); await start(data.data); };
  const logout = async () => { try { await api.post('/auth/logout'); } finally { setUser(null); setPerms({}); } };
  const can = (module, action = 'read') => Boolean(perms[module]?.includes(action));

  return <Ctx.Provider value={{ user, loading, login, logout, can, settings, loadSettings }}>{children}</Ctx.Provider>;
}
