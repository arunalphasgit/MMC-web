import { useState } from 'react';
import { ArrowDownUp, FileDown, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { errMsg, toInputDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { useList } from '../hooks.js';
import { Confirm, Empty, ErrorBox, Field, Modal, PageHeader, Pagination, Spinner, useToast } from './ui.jsx';

// A reusable list + create/edit/delete page. Products and Expenses are built with it.
export default function DataPage({
  title,
  subtitle,
  endpoint,
  module,
  columns,
  fields,
  defaults,
  filters = [],
  searchHint = 'Search…',
  receipts = false,
  singular = 'item',
  allowClearAll = false,
}) {
  const { can } = useAuth();
  const toast = useToast();
  const [flt, setFlt] = useState({});
  const [sort, setSort] = useState('');
  const list = useList(endpoint, { ...flt, sort: sort || undefined });
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const openForm = (row) => {
    const f = { ...defaults };
    if (row) {
      for (const fl of fields) {
        f[fl.name] = fl.type === 'date' ? toInputDate(row[fl.name]) : row[fl.name] ?? '';
      }
    }
    setForm(f);
    setFile(null);
    setModal({ row });
  };

  const toggleSort = (key) => setSort((s) => (s === key ? `-${key}` : s === `-${key}` ? '' : key));

  const save = async (e) => {
    e.preventDefault();
    if (saving) return; // blocks double submit
    setSaving(true);
    try {
      const body = {};
      for (const f of fields) {
        let v = form[f.name];
        if (f.type === 'number') v = v === '' || v === undefined ? undefined : Number(v);
        else if (f.type === 'checkbox') v = Boolean(v);
        else if (v === '' && !['text', 'textarea'].includes(f.type)) v = undefined;
        body[f.name] = v;
      }
      const { data } = modal.row ? await api.put(`${endpoint}/${modal.row._id}`, body) : await api.post(endpoint, body);
      if (receipts && file) {
        const fd = new FormData();
        fd.append('receipt', file);
        await api.post(`${endpoint}/${data.data._id}/receipt`, fd);
      }
      toast(data.message);
      setModal(null);
      list.reload();
    } catch (err) {
      toast(errMsg(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      const { data } = await api.delete(`${endpoint}/${del._id}`);
      toast(data.message);
      setDel(null);
      list.reload();
    } catch (err) {
      toast(errMsg(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const clearAllLogs = async () => {
    if (clearing) return;
    setClearing(true);
    try {
      const { data } = await api.delete(`${endpoint}/clear`);
      toast(data.message || 'Logs cleared');
      setConfirmClear(false);
      list.reload();
    } catch (err) {
      toast(errMsg(err), 'error');
    } finally {
      setClearing(false);
    }
  };

  const viewReceipt = async (row) => {
    try {
      const r = await api.get(`${endpoint}/${row._id}/receipt`, { responseType: 'blob' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(r.data);
      a.target = '_blank';
      a.rel = 'noopener';
      a.click();
    } catch (err) {
      toast(errMsg(err), 'error');
    }
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle}>
        <div className="flex items-center gap-2">
          {allowClearAll && can(module, 'delete') && (
            <button type="button" className="btn btn-ghost text-red-700" onClick={() => setConfirmClear(true)}>
              <Trash2 size={16} /> Clear logs
            </button>
          )}
          {can(module, 'create') && (
            <button className="btn btn-primary" onClick={() => openForm(null)}>
              <Plus size={18} /> Add {singular}
            </button>
          )}
        </div>
      </PageHeader>

      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-sand p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-3 text-mocha/60" />
            <input
              className="input pl-9"
              placeholder={searchHint}
              value={list.q}
              onChange={(e) => list.setQ(e.target.value)}
              aria-label="Search"
            />
          </div>
          {filters.map((f) => (
            <select
              key={f.name}
              className="input sm:w-48"
              aria-label={f.label}
              value={flt[f.name] || ''}
              onChange={(e) => setFlt({ ...flt, [f.name]: e.target.value || undefined })}
            >
              <option value="">{f.label}: All</option>
              {f.options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ))}
        </div>

        {list.loading ? (
          <Spinner />
        ) : list.error ? (
          <ErrorBox message={list.error} onRetry={list.reload} />
        ) : list.items.length === 0 ? (
          <Empty text={`No ${title.toLowerCase()} found`} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-sand/40">
                <tr>
                  {columns.map((c) => (
                    <th key={c.key} className="th">
                      {c.sortable ? (
                        <button
                          className="inline-flex items-center gap-1 hover:text-espresso"
                          onClick={() => toggleSort(c.key)}
                        >
                          {c.label}
                          <ArrowDownUp size={12} />
                        </button>
                      ) : (
                        c.label
                      )}
                    </th>
                  ))}
                  {receipts && <th className="th">Receipt</th>}
                  <th className="th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {list.items.map((row) => (
                  <tr key={row._id} className="transition hover:bg-cream/70">
                    {columns.map((c) => (
                      <td key={c.key} className="td">
                        {c.render ? c.render(row) : row[c.key] ?? '-'}
                      </td>
                    ))}
                    {receipts && (
                      <td className="td">
                        {row.receipt ? (
                          <button
                            className="inline-flex items-center gap-1 text-mocha underline"
                            onClick={() => viewReceipt(row)}
                          >
                            <FileDown size={14} /> View
                          </button>
                        ) : (
                          '-'
                        )}
                      </td>
                    )}
                    <td className="td text-right">
                      {can(module, 'update') && (
                        <button
                          className="btn btn-ghost !px-2"
                          onClick={() => openForm(row)}
                          aria-label={`Edit ${singular}`}
                        >
                          <Pencil size={15} />
                        </button>
                      )}{' '}
                      {can(module, 'delete') && (
                        <button
                          className="btn btn-ghost !px-2 text-red-700"
                          onClick={() => setDel(row)}
                          aria-label={`Delete ${singular}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination {...list} />
      </div>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.row ? `Edit ${singular}` : `Add ${singular}`}>
        <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
          {fields.map((f) => (
            <div key={f.name} className={f.full || f.type === 'textarea' ? 'sm:col-span-2' : ''}>
              {f.type === 'checkbox' ? (
                <label className="flex items-center gap-2 pt-6 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-mocha"
                    checked={!!form[f.name]}
                    onChange={(e) => setForm({ ...form, [f.name]: e.target.checked })}
                  />{' '}
                  {f.label}
                </label>
              ) : (
                <Field label={f.label}>
                  {f.type === 'select' ? (
                    <select
                      className="input"
                      required={f.required}
                      value={form[f.name] ?? ''}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    >
                      <option value="">Select…</option>
                      {f.options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : f.type === 'textarea' ? (
                    <textarea
                      className="input"
                      rows={2}
                      maxLength={500}
                      value={form[f.name] ?? ''}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    />
                  ) : (
                    <input
                      className="input"
                      type={f.type}
                      required={f.required}
                      step={f.type === 'number' ? f.step || 'any' : undefined}
                      min={f.type === 'number' ? 0 : undefined}
                      value={form[f.name] ?? ''}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    />
                  )}
                </Field>
              )}
            </div>
          ))}
          {receipts && (
            <div className="sm:col-span-2">
              <Field label="Receipt (JPG, PNG or PDF, max 3 MB)">
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="input"
                  onChange={(e) => setFile(e.target.files[0] || null)}
                />
              </Field>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
            <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <Confirm
        open={!!del}
        title={`Delete ${singular}?`}
        message="This cannot be undone. The action is recorded in the audit log."
        busy={deleting}
        onYes={remove}
        onNo={() => setDel(null)}
        yes="Delete"
      />

      <Confirm
        open={confirmClear}
        title="Clear all logs?"
        message="This will permanently remove all log records. This cannot be undone."
        busy={clearing}
        onYes={clearAllLogs}
        onNo={() => setConfirmClear(false)}
        yes="Clear logs"
      />
    </>
  );
}