import { useState } from 'react';
import { Plus, Undo2 } from 'lucide-react';
import api, { dateFmt, errMsg, money } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useList } from '../hooks.js';
import PaymentModal from '../components/PaymentModal.jsx';
import { Badge, Confirm, Empty, ErrorBox, PageHeader, Pagination, Spinner, statusTone, useToast } from '../components/ui.jsx';

export default function Payments() {
  const { can, settings } = useAuth(); const toast = useToast(); const cur = settings.currency;
  const [flt, setFlt] = useState({});
  const list = useList('/payments', flt);
  const [open, setOpen] = useState(false); const [voiding, setVoiding] = useState(null); const [busy, setBusy] = useState(false);

  const doVoid = async () => {
    setBusy(true);
    try { const { data } = await api.patch(`/payments/${voiding._id}/void`); toast(data.message); list.reload(); }
    catch (err) { toast(errMsg(err), 'error'); } finally { setBusy(false); setVoiding(null); }
  };

  return (
    <>
      <PageHeader title="Payments" subtitle="Money received against sales">
        {can('payments', 'create') && <button className="btn btn-primary" onClick={() => setOpen(true)}><Plus size={18} /> Record payment</button>}
      </PageHeader>
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-sand p-4 sm:flex-row">
          <select className="input sm:w-44" aria-label="Method" value={flt.method || ''} onChange={(e) => setFlt({ ...flt, method: e.target.value || undefined })}><option value="">Method: All</option>{['cash', 'upi', 'card', 'bank', 'other'].map((m) => <option key={m}>{m}</option>)}</select>
          <select className="input sm:w-44" aria-label="Status" value={flt.status || ''} onChange={(e) => setFlt({ ...flt, status: e.target.value || undefined })}><option value="">Status: All</option><option>valid</option><option>void</option></select>
        </div>
        {list.loading ? <Spinner /> : list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : list.items.length === 0 ? <Empty text="No payments recorded" /> : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-sand/40"><tr>{['Date', 'Invoice', 'Customer', 'Amount', 'Method', 'Reference', 'Status', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-sand/70">{list.items.map((p) => (
              <tr key={p._id} className="transition hover:bg-cream/70">
                <td className="td">{dateFmt(p.date)}</td><td className="td font-medium">{p.sale?.invoiceNo || '-'}</td><td className="td">{p.sale?.customerName || '-'}</td>
                <td className="td"><b>{money(p.amount, cur)}</b></td><td className="td capitalize">{p.method}</td><td className="td">{p.reference || '-'}</td>
                <td className="td"><Badge tone={statusTone(p.status)}>{p.status}</Badge></td>
                <td className="td text-right">{p.status === 'valid' && can('payments', 'delete') && <button className="btn btn-ghost !px-2 text-red-700" title="Void payment" aria-label="Void payment" onClick={() => setVoiding(p)}><Undo2 size={15} /></button>}</td>
              </tr>))}</tbody></table></div>
        )}
        <Pagination {...list} />
      </div>
      <PaymentModal open={open} onClose={() => setOpen(false)} onSaved={list.reload} />
      <Confirm open={!!voiding} title="Void this payment?" message="The payment stays in history as VOID and the sale balance is recalculated." busy={busy} onYes={doVoid} onNo={() => setVoiding(null)} yes="Void payment" />
    </>
  );
}
