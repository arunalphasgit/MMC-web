import { useState } from 'react';
import { Check, Pause, Play, X } from 'lucide-react';
import api, { dateFmt, errMsg } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useList } from '../hooks.js';
import { Badge, Confirm, Empty, ErrorBox, PageHeader, Pagination, Spinner, statusTone, useToast } from '../components/ui.jsx';

const TABS = ['', 'pending', 'active', 'suspended', 'rejected'];
const ROLES = ['admin', 'manager', 'staff', 'viewer'];

export default function Users() {
  const { user: me, can } = useAuth(); const toast = useToast();
  const [tab, setTab] = useState('pending');
  const list = useList('/users', { status: tab || undefined });
  const [ask, setAsk] = useState(null); const [busy, setBusy] = useState(false);
  const canEdit = can('users', 'update');

  const act = async () => {
    setBusy(true);
    try { const { data } = await api.patch(`/users/${ask.u._id}/status`, { status: ask.status }); toast(data.message); list.reload(); }
    catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); setAsk(null); }
  };
  const setRole = async (u, role) => {
    try { await api.patch(`/users/${u._id}/role`, { role }); toast('Role updated'); } catch (e) { toast(errMsg(e), 'error'); } finally { list.reload(); }
  };
  const locked = (u) => u._id === me._id || u.role === 'superadmin' || (u.role === 'admin' && me.role !== 'superadmin');
  const verbs = { active: 'Approve / activate', rejected: 'Reject', suspended: 'Suspend' };

  return (
    <>
      <PageHeader title="Users" subtitle="Approve registrations, set roles and control access" />
      <div className="mb-4 flex flex-wrap gap-1 rounded-xl bg-sand/60 p-1 sm:inline-flex" role="tablist">
        {TABS.map((t) => <button key={t || 'all'} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition ${tab === t ? 'bg-mocha text-white shadow' : 'hover:bg-sand'}`}>{t || 'all'}</button>)}
      </div>
      <div className="card overflow-hidden">
        {list.loading ? <Spinner /> : list.error ? <ErrorBox message={list.error} onRetry={list.reload} /> : list.items.length === 0 ? <Empty text="No users in this view" /> : (
          <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-sand/40"><tr>{['Name', 'Email', 'Role', 'Status', 'Registered', 'Actions'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-sand/70">{list.items.map((u) => (
              <tr key={u._id} className="transition hover:bg-cream/70">
                <td className="td font-medium">{u.name}</td><td className="td">{u.email}</td>
                <td className="td">{canEdit && !locked(u) ? <select className="input !w-32 !py-1" aria-label={`Role of ${u.name}`} value={u.role} onChange={(e) => setRole(u, e.target.value)}>{ROLES.filter((r) => r !== 'admin' || me.role === 'superadmin').map((r) => <option key={r}>{r}</option>)}</select> : <Badge>{u.role}</Badge>}</td>
                <td className="td"><Badge tone={statusTone(u.status)}>{u.status}</Badge></td><td className="td">{dateFmt(u.createdAt)}</td>
                <td className="td">{canEdit && !locked(u) && <div className="flex gap-1">
                  {['pending', 'rejected', 'suspended'].includes(u.status) && <button className="btn btn-ghost !px-2 text-emerald-700" title="Approve" aria-label="Approve" onClick={() => setAsk({ u, status: 'active' })}>{u.status === 'suspended' ? <Play size={15} /> : <Check size={15} />}</button>}
                  {u.status === 'pending' && <button className="btn btn-ghost !px-2 text-red-700" title="Reject" aria-label="Reject" onClick={() => setAsk({ u, status: 'rejected' })}><X size={15} /></button>}
                  {u.status === 'active' && <button className="btn btn-ghost !px-2 text-amber-700" title="Suspend" aria-label="Suspend" onClick={() => setAsk({ u, status: 'suspended' })}><Pause size={15} /></button>}
                </div>}</td>
              </tr>))}</tbody></table></div>
        )}
        <Pagination {...list} />
      </div>
      <Confirm open={!!ask} danger={ask?.status !== 'active'} title={`${verbs[ask?.status] || ''}?`} message={`${ask?.u.name} (${ask?.u.email})`} busy={busy} onYes={act} onNo={() => setAsk(null)} yes="Yes, continue" />
    </>
  );
}
