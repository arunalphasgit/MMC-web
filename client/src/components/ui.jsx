import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Inbox, Loader2, X, XCircle } from 'lucide-react';
import { useCountUp } from '../hooks.js';

/* ---------- Toasts ---------- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random();
    setList((l) => [...l, { id, message, type }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 4000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={`animate-fade-up flex items-start gap-2 rounded-xl px-4 py-3 text-sm text-white shadow-soft ${t.type === 'error' ? 'bg-red-700' : 'bg-espresso'}`}>
            {t.type === 'error' ? <XCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------- Small pieces ---------- */
export const Spinner = ({ label = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-2 p-10 text-mocha" role="status"><Loader2 className="animate-spin" size={20} /> {label}</div>
);
export const ErrorBox = ({ message, onRetry }) => (
  <div className="m-4 flex flex-col items-center gap-3 rounded-xl bg-red-50 p-6 text-center text-red-800" role="alert">
    <AlertTriangle /> <p className="text-sm">{message}</p>
    {onRetry && <button className="btn btn-ghost" onClick={onRetry}>Try again</button>}
  </div>
);
export const Empty = ({ text = 'Nothing here yet' }) => (
  <div className="flex flex-col items-center gap-2 p-10 text-mocha/80"><Inbox size={36} /><p className="text-sm">{text}</p></div>
);
const TONES = { green: 'bg-emerald-100 text-emerald-800', yellow: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-800', gray: 'bg-sand text-espresso', blue: 'bg-sky-100 text-sky-800' };
export const Badge = ({ tone = 'gray', children }) => <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${TONES[tone]}`}>{children}</span>;
export const statusTone = (s) => ({ active: 'green', paid: 'green', valid: 'green', pending: 'yellow', partial: 'blue', cancelled: 'red', void: 'red', rejected: 'red', suspended: 'red' }[s] || 'gray');

/* ---------- Modal + Confirm ---------- */
export function Modal({ open, title, onClose, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 py-8 sm:py-12 animate-fade-in" role="dialog" aria-modal="true" aria-label={title}>
      <div className="fixed inset-0 bg-espresso/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`card animate-scale-in relative my-auto w-full p-5 sm:p-6 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 hover:bg-sand" aria-label="Close"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
export const Confirm = ({ open, title, message, onYes, onNo, busy, danger = true, yes = 'Confirm' }) => (
  <Modal open={open} title={title} onClose={onNo}>
    <p className="mb-5 text-sm text-mocha">{message}</p>
    <div className="flex justify-end gap-2">
      <button className="btn btn-ghost" onClick={onNo} disabled={busy}>Cancel</button>
      <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onYes} disabled={busy}>{busy ? 'Please wait…' : yes}</button>
    </div>
  </Modal>
);

/* ---------- Layout helpers ---------- */
export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div><h1 className="text-2xl font-bold">{title}</h1>{subtitle && <p className="text-sm text-mocha">{subtitle}</p>}</div>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);
export function Pagination({ page, pages, total, setPage }) {
  return (
    <div className="flex items-center justify-between border-t border-sand px-4 py-3 text-sm text-mocha">
      <span>{total} record{total === 1 ? '' : 's'}</span>
      <div className="flex items-center gap-2">
        <button className="btn btn-ghost !px-2" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button>
        <span>Page {page} / {pages}</span>
        <button className="btn btn-ghost !px-2" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={18} /></button>
      </div>
    </div>
  );
}
export function StatCard({ label, value, icon: Icon, format, delay = 0, tone = 'text-mocha' }) {
  const v = useCountUp(Number(value) || 0);
  return (
    <div className="card animate-fade-up p-5 transition hover:-translate-y-1 hover:shadow-lg" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center justify-between"><p className="text-xs font-semibold uppercase tracking-wide text-mocha">{label}</p><span className={`rounded-lg bg-sand/70 p-2 ${tone}`}><Icon size={18} /></span></div>
      <p className="mt-3 text-2xl font-bold">{format(v)}</p>
    </div>
  );
}
export const Field = ({ label, children, hint }) => (
  <label className="block"><span className="label">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-mocha/70">{hint}</span>}</label>
);