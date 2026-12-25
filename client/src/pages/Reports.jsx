import { useCallback, useEffect, useState } from 'react';
import { FileDown, FileText } from 'lucide-react';
import api, { dateFmt, download, errMsg, money } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Empty, ErrorBox, PageHeader, Spinner, useToast } from '../components/ui.jsx';

const PERIODS = ['daily', 'weekly', 'monthly', 'yearly'];

export default function Reports() {
  const { settings } = useAuth(); const toast = useToast(); const cur = settings.currency;
  const [period, setPeriod] = useState('monthly'); const [r, setR] = useState(null); const [err, setErr] = useState('');
  const load = useCallback(() => { setR(null); setErr(''); api.get('/reports', { params: { period } }).then(({ data }) => setR(data.data)).catch((e) => setErr(errMsg(e))); }, [period]);
  useEffect(load, [load]);

  const exportFile = async (format) => {
    try { const res = await api.get('/reports', { params: { period, format }, responseType: 'blob' }); download(res.data, `mmc-${period}-report.${format}`); }
    catch (e) { toast(errMsg(e), 'error'); }
  };
  const s = r?.summary;
  const cards = s && [['Sales', s.salesTotal], ['Payments received', s.received], ['Pending', s.pending], ['Expenses', s.expenses], ['Profit / Loss', s.profit]];

  return (
    <>
      <PageHeader title="Reports" subtitle={r ? `${dateFmt(r.from)} – ${dateFmt(r.to)}` : ' '}>
        <button className="btn btn-ghost" onClick={() => exportFile('csv')}><FileDown size={16} /> CSV</button>
        <button className="btn btn-primary" onClick={() => exportFile('pdf')}><FileText size={16} /> PDF</button>
      </PageHeader>
      <div className="mb-4 inline-flex rounded-xl bg-sand/60 p-1" role="tablist">
        {PERIODS.map((p) => <button key={p} role="tab" aria-selected={period === p} onClick={() => setPeriod(p)} className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition ${period === p ? 'bg-mocha text-white shadow' : 'text-espresso hover:bg-sand'}`}>{p}</button>)}
      </div>
      {err ? <ErrorBox message={err} onRetry={load} /> : !r ? <Spinner /> : (
        <div className="animate-fade-up space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{cards.map(([k, v]) => (
            <div key={k} className="card p-4"><p className="text-xs font-semibold uppercase tracking-wide text-mocha">{k}</p><p className={`mt-2 text-xl font-bold ${k === 'Profit / Loss' && v < 0 ? 'text-red-700' : ''}`}>{money(v, cur)}</p></div>))}</div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-5"><h2 className="mb-3 font-semibold">Expenses by category</h2>
              {r.expensesByCategory.length === 0 ? <Empty text="No expenses in this period" /> : <ul className="divide-y divide-sand">{r.expensesByCategory.map((e) => <li key={e.category} className="flex justify-between py-2 text-sm"><span>{e.category} <span className="text-mocha">({e.count})</span></span><b>{money(e.total, cur)}</b></li>)}</ul>}</div>
            <div className="card p-5"><h2 className="mb-3 font-semibold">Sales in this period ({s.salesCount})</h2>
              {r.sales.length === 0 ? <Empty text="No sales in this period" /> : <ul className="max-h-72 divide-y divide-sand overflow-auto">{r.sales.map((x) => <li key={x.invoiceNo} className="flex justify-between py-2 text-sm"><span>{x.invoiceNo} · {x.customerName}</span><b>{money(x.total, cur)}</b></li>)}</ul>}</div>
          </div>
        </div>
      )}
    </>
  );
}
