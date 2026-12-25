import { useEffect, useState } from 'react';
import api, { errMsg, money } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Field, Modal, useToast } from './ui.jsx';

// Record a payment against a sale. Used on both the Sales and Payments pages.
export default function PaymentModal({ open, onClose, onSaved, sale }) {
  const { settings } = useAuth(); const toast = useToast();
  const [sales, setSales] = useState([]); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ saleId: '', amount: '', method: 'cash', reference: '' });

  useEffect(() => {
    if (!open) return;
    if (sale) { setF({ saleId: sale._id, amount: (sale.total - sale.paidAmount).toFixed(2), method: 'cash', reference: '' }); return; }
    setF({ saleId: '', amount: '', method: 'cash', reference: '' });
    api.get('/sales', { params: { open: 1, limit: 100 } }).then(({ data }) => setSales(data.data.items)).catch(() => toast('Could not load open sales', 'error'));
  }, [open, sale]); // eslint-disable-line

  const pick = (id) => { const s = sales.find((x) => x._id === id); setF({ ...f, saleId: id, amount: s ? (s.total - s.paidAmount).toFixed(2) : '' }); };
  const submit = async (e) => {
    e.preventDefault(); if (busy) return; setBusy(true);
    try { const { data } = await api.post('/payments', { ...f, amount: Number(f.amount), reference: f.reference || undefined }); toast(data.message); onSaved?.(); onClose(); }
    catch (err) { toast(errMsg(err), 'error'); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record payment">
      <form onSubmit={submit} className="space-y-3">
        {sale ? <p className="rounded-xl bg-sand/50 p-3 text-sm"><b>{sale.invoiceNo}</b> · {sale.customerName}<br />Balance due: <b>{money(sale.total - sale.paidAmount, settings.currency)}</b></p> : (
          <Field label="Sale"><select className="input" required value={f.saleId} onChange={(e) => pick(e.target.value)}>
            <option value="">Select a sale with balance due…</option>
            {sales.map((s) => <option key={s._id} value={s._id}>{s.invoiceNo} – {s.customerName} (due {money(s.total - s.paidAmount, settings.currency)})</option>)}
          </select></Field>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Amount"><input className="input" type="number" min="0.01" step="0.01" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
          <Field label="Method"><select className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{['cash', 'upi', 'card', 'bank', 'other'].map((m) => <option key={m}>{m}</option>)}</select></Field>
        </div>
        <Field label="Reference (optional)" hint="e.g. UPI transaction note. Never enter card numbers, PINs or passwords."><input className="input" maxLength={100} value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></Field>
        <div className="flex justify-end gap-2 pt-2"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save payment'}</button></div>
      </form>
    </Modal>
  );
}
