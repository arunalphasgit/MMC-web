import { useEffect, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { ArcElement, BarElement, CategoryScale, Chart, Filler, LineElement, LinearScale, PointElement, Tooltip } from 'chart.js';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Clock, PiggyBank, ShoppingCart, TrendingDown, Wallet } from 'lucide-react';
import api, { dateFmt, errMsg, money } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Badge, Empty, ErrorBox, PageHeader, Spinner, StatCard } from '../components/ui.jsx';

Chart.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Filler, Tooltip);
const opts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: '#EADFCB' } }, x: { grid: { display: false } } } };

export default function Dashboard() {
  const { settings } = useAuth(); const cur = settings.currency;
  const [d, setD] = useState(null); const [err, setErr] = useState('');
  const load = () => { setErr(''); api.get('/dashboard').then(({ data }) => setD(data.data)).catch((e) => setErr(errMsg(e))); };
  useEffect(load, []);
  if (err) return <ErrorBox message={err} onRetry={load} />;
  if (!d) return <Spinner />;
  const fmt = (v) => money(v, cur); const t = d.totals;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total sales" value={t.sales} icon={ShoppingCart} format={fmt} />
        <StatCard label="Payments received" value={t.received} icon={Wallet} format={fmt} delay={60} tone="text-emerald-700" />
        <StatCard label="Pending payments" value={t.pending} icon={Clock} format={fmt} delay={120} tone="text-amber-700" />
        <StatCard label="Total expenses" value={t.expenses} icon={TrendingDown} format={fmt} delay={180} tone="text-red-700" />
        <StatCard label="Business balance" value={t.balance} icon={PiggyBank} format={fmt} delay={240} tone={t.balance < 0 ? 'text-red-700' : 'text-emerald-700'} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="card animate-fade-up p-5"><h2 className="mb-3 font-semibold">Monthly sales</h2><div className="h-64"><Bar options={opts} data={{ labels: d.monthlySales.map((m) => m.label), datasets: [{ data: d.monthlySales.map((m) => m.total), backgroundColor: '#8B5E3C', borderRadius: 8 }] }} /></div></div>
        <div className="card animate-fade-up p-5"><h2 className="mb-3 font-semibold">Monthly expenses</h2><div className="h-64"><Line options={opts} data={{ labels: d.monthlyExpenses.map((m) => m.label), datasets: [{ data: d.monthlyExpenses.map((m) => m.total), borderColor: '#B45309', backgroundColor: 'rgba(201,169,124,.35)', fill: true, tension: 0.35, pointRadius: 4 }] }} /></div></div>
      </div>
      <div className={`mt-6 grid gap-4 ${d.activity ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
        <div className="card animate-fade-up p-5"><h2 className="mb-3 font-semibold">Recent transactions</h2>
          {d.recent.length === 0 ? <Empty text="No transactions yet" /> : <ul className="divide-y divide-sand">{d.recent.map((r, i) => (
            <li key={i} className="flex items-center gap-3 py-2.5 text-sm">
              <span className={`grid h-8 w-8 place-items-center rounded-full ${r.type === 'sale' ? 'bg-sand text-mocha' : 'bg-emerald-100 text-emerald-700'}`}>{r.type === 'sale' ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}</span>
              <div className="min-w-0 flex-1"><p className="truncate font-medium">{r.title}</p><p className="text-xs text-mocha">{r.ref} · {dateFmt(r.date)}</p></div>
              <b>{fmt(r.amount)}</b>
            </li>))}</ul>}
        </div>
        <div className="card animate-fade-up p-5"><h2 className="mb-3 flex items-center gap-2 font-semibold"><AlertTriangle size={18} className="text-amber-600" /> Low stock</h2>
          {d.lowStock.length === 0 ? <Empty text="All products are well stocked" /> : <ul className="divide-y divide-sand">{d.lowStock.map((p) => (
            <li key={p._id} className="flex items-center justify-between py-2.5 text-sm"><div><p className="font-medium">{p.name}</p><p className="text-xs text-mocha">{p.sku}</p></div><Badge tone={p.stock === 0 ? 'red' : 'yellow'}>{p.stock} left</Badge></li>))}</ul>}
        </div>
        {d.activity && <div className="card animate-fade-up p-5"><h2 className="mb-3 font-semibold">Recent activity</h2>
          {d.activity.length === 0 ? <Empty text="No activity yet" /> : <ul className="divide-y divide-sand">{d.activity.map((a) => (
            <li key={a._id} className="py-2.5 text-sm"><p className="font-medium">{a.action}</p><p className="text-xs text-mocha">{a.userName || 'System'} · {dateFmt(a.createdAt)}</p></li>))}</ul>}
        </div>}
      </div>
    </>
  );
}
