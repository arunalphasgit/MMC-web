import { useEffect, useState } from 'react';
import { Ban, Pencil, Plus, Search, Trash2, Wallet } from 'lucide-react';
import api, { dateFmt, errMsg, money, toInputDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useList } from '../hooks.js';
import PaymentModal from '../components/PaymentModal.jsx';
import { Badge, Confirm, Empty, ErrorBox, Field, Modal, PageHeader, Pagination, Spinner, statusTone, useToast } from '../components/ui.jsx';

const blankItem = { productId: '', name: '', qty: 1, price: '' };

function NewSale({ open, onClose, onSaved }) {
  const { settings } = useAuth(); const toast = useToast();
  const [products, setProducts] = useState([]); const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ customerName: '', date: toInputDate(new Date()), discount: 0, notes: '' });
  const [items, setItems] = useState([{ ...blankItem }]);

  useEffect(() => {
    if (!open) return;
    setF({ customerName: '', date: toInputDate(new Date()), discount: 0, notes: '' }); setItems([{ ...blankItem }]);
    api.get('/products', { params: { limit: 100 } }).then(({ data }) => setProducts(data.data.items.filter((p) => p.active))).catch(() => {});
  }, [open]);

  const setItem = (i, patch) => setItems(items.map((it, x) => (x === i ? { ...it, ...patch } : it)));
  const pickProduct = (i, id) => { const p = products.find((x) => x._id === id); setItem(i, p ? { productId: id, name: p.name, price: p.price } : { productId: '', name: '', price: '' }); };
  const subtotal = items.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
  const total = Math.max(0, subtotal - (Number(f.discount) || 0));

  const submit = async (e) => {
    e.preventDefault(); if (busy) return; setBusy(true);
    try {
      const body = { customerName: f.customerName, date: f.date, discount: Number(f.discount) || 0, notes: f.notes || undefined,
        items: items.map((it) => ({ productId: it.productId || undefined, name: it.name || undefined, qty: Number(it.qty), price: Number(it.price) })) };
      const { data } = await api.post('/sales', body); toast(data.message); onSaved(); onClose();
    } catch (err) { toast(errMsg(err), 'error'); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="New sale" wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Customer"><input className="input" required maxLength={100} value={f.customerName} onChange={(e) => setF({ ...f, customerName: e.target.value })} /></Field>
          <Field label="Date"><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        </div>
        <div className="space-y-2">
          <p className="label">Items</p>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 rounded-xl bg-cream/60 p-2">
              <select className="input col-span-12 sm:col-span-4" value={it.productId} onChange={(e) => pickProduct(i, e.target.value)} aria-label="Product"><option value="">Custom item…</option>{products.map((p) => <option key={p._id} value={p._id}>{p.name} ({p.stock} in stock)</option>)}</select>
              <input className="input col-span-12 sm:col-span-3" placeholder="Item name" required disabled={!!it.productId} value={it.name} onChange={(e) => setItem(i, { name: e.target.value })} aria-label="Item name" />
              <input className="input col-span-4 sm:col-span-2" type="number" min="1" step="1" required value={it.qty} onChange={(e) => setItem(i, { qty: e.target.value })} aria-label="Quantity" />
              <input className="input col-span-6 sm:col-span-2" type="number" min="0" step="0.01" required placeholder="Price" value={it.price} onChange={(e) => setItem(i, { price: e.target.value })} aria-label="Price" />
              <button type="button" className="btn btn-ghost col-span-2 sm:col-span-1 !px-2 text-red-700" disabled={items.length === 1} onClick={() => setItems(items.filter((_, x) => x !== i))} aria-label="Remove item"><Trash2 size={16} /></button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost" onClick={() => setItems([...items, { ...blankItem }])}><Plus size={16} /> Add item</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Discount"><input className="input" type="number" min="0" step="0.01" value={f.discount} onChange={(e) => setF({ ...f, discount: e.target.value })} /></Field>
          <Field label="Notes"><input className="input" maxLength={500} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-sand/50 p-3"><span className="text-sm">Subtotal {money(subtotal, settings.currency)}</span><b className="text-lg">Total {money(total, settings.currency)}</b></div>
        <div className="flex justify-end gap-2"><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Create sale'}</button></div>
      </form>
    </Modal>
  );
}

export default function Sales() {
  const { can, settings } = useAuth(); const toast = useToast(); const cur = settings.currency;
  const [flt, setFlt] = useState({}); const [sort, setSort] = useState('');
  const list = useList('/sales', { ...flt, sort: sort || undefined });
  const [creating, setCreating] = useState(false); const [edit, setEdit] = useState(null); const [pay, setPay] = useState(null); const [cancel, setCancel] = useState(null);
  const [busy, setBusy] = useState(false);

  const saveEdit = async (e) => {
    e.preventDefault(); if (busy) return; setBusy(true);
    try { const { data } = await api.put(`/sales/${edit._id}`, { customerName: edit.customerName, date: edit.date, notes: edit.notes || '' }); toast(data.message); setEdit(null); list.reload(); }
    catch (err) { toast(errMsg(err), 'error'); } finally { setBusy(false); }
  };
  const doCancel = async () => {
    setBusy(true);
    try { const { data } = await api.patch(`/sales/${cancel._id}/cancel`); toast(data.message); setCancel(null); list.reload(); }
    catch (err) { toast(errMsg(err), 'error'); setCancel(null); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Sales" subtitle="Invoices and sales history">
        {can('sales', 'create') && <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={18} /> New sale</button>}
      </PageHeader>
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-sand p-4 sm:flex-row">
          <div className="relative flex-1"><Search size={16} className="absolute left-3 top-3 text-mocha/60" /><input className="input pl-9" placeholder="Search invoice or customer…" value={list.q} onChange={(e) => list.setQ(e.target.value)} aria-label="Search" /></div>
          <select className="input sm:w-44" aria-label="Payment status" value={flt.paymentStatus || ''} onChange={(e) => setFlt({ ...flt, paymentStatus: e.target.value || undefined })}><option value="">Payment: All</option><option>pending</option><option>partial</option><option>paid</option></select>
          <select className="input sm:w-40" aria-label="Status" value={flt.status || ''} onChange={(e) => setFlt({ ...flt, status: e.target.value || undefined })}><option value="">Status: All</option><option>active</option><option>cancelled</option></select>
          <select className="input sm:w-40" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="">Newest first</option><option value="-total">Highest total</option><option value="total">Lowest total</option></select>
        </div>
        {list.loading ? <Spinner /> : list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : list.items.length === 0 ? <Empty text="No sales found" /> : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-sand/40"><tr>{['Invoice', 'Date', 'Customer', 'Total', 'Paid', 'Payment', 'Status', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-sand/70">{list.items.map((s) => (
              <tr key={s._id} className="transition hover:bg-cream/70">
                <td className="td font-medium">{s.invoiceNo}</td><td className="td">{dateFmt(s.date)}</td><td className="td">{s.customerName}</td>
                <td className="td"><b>{money(s.total, cur)}</b></td><td className="td">{money(s.paidAmount, cur)}</td>
                <td className="td"><Badge tone={statusTone(s.paymentStatus)}>{s.paymentStatus}</Badge></td><td className="td"><Badge tone={statusTone(s.status)}>{s.status}</Badge></td>
                <td className="td text-right">{s.status === 'active' && <>
                  {can('payments', 'create') && s.paymentStatus !== 'paid' && <button className="btn btn-ghost !px-2" title="Receive payment" aria-label="Receive payment" onClick={() => setPay(s)}><Wallet size={15} /></button>}{' '}
                  {can('sales', 'update') && <button className="btn btn-ghost !px-2" aria-label="Edit sale" onClick={() => setEdit({ ...s, date: toInputDate(s.date) })}><Pencil size={15} /></button>}{' '}
                  {can('sales', 'delete') && <button className="btn btn-ghost !px-2 text-red-700" aria-label="Cancel sale" onClick={() => setCancel(s)}><Ban size={15} /></button>}</>}</td>
              </tr>))}</tbody></table></div>
        )}
        <Pagination {...list} />
      </div>
      <NewSale open={creating} onClose={() => setCreating(false)} onSaved={list.reload} />
      <PaymentModal open={!!pay} sale={pay} onClose={() => setPay(null)} onSaved={list.reload} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title={`Edit ${edit?.invoiceNo || ''}`}>
        {edit && <form onSubmit={saveEdit} className="space-y-3">
          <Field label="Customer"><input className="input" required value={edit.customerName} onChange={(e) => setEdit({ ...edit, customerName: e.target.value })} /></Field>
          <Field label="Date"><input className="input" type="date" required value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
          <Field label="Notes" hint="Items and prices are locked. To change them, cancel this sale and create a new one."><input className="input" maxLength={500} value={edit.notes || ''} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></div>
        </form>}
      </Modal>
      <Confirm open={!!cancel} title="Cancel this sale?" message={`${cancel?.invoiceNo} will be cancelled and its stock returned to inventory. Sales with payments must have the payments voided first.`} busy={busy} onYes={doCancel} onNo={() => setCancel(null)} yes="Cancel sale" />
    </>
  );
}
