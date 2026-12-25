import { useEffect, useState } from 'react';
import api, { errMsg } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { ErrorBox, Field, PageHeader, Spinner, useToast } from '../components/ui.jsx';

const DEFAULT_CATS = ['Raw Oats & Ingredients', 'Packaging', 'Delivery', 'Other'];

export default function Settings() {
  const { can, loadSettings } = useAuth();
  const toast = useToast();
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () =>
    api
      .get('/settings')
      .then(({ data }) => {
        const categories =
          data.data.expenseCategories?.length > 0
            ? data.data.expenseCategories
            : DEFAULT_CATS;
        setF({ ...data.data, cats: categories.join(', ') });
      })
      .catch((e) => setErr(errMsg(e)));

  useEffect(() => {
    load();
  }, []);

  const editable = can('settings', 'update');

  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const body = {
        businessName: f.businessName,
        currency: f.currency,
        lowStockNotify: !!f.lowStockNotify,
        contactEmail: f.contactEmail || '',
        expenseCategories: f.cats
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
      };
      const { data } = await api.put('/settings', body);
      toast(data.message);
      await loadSettings();
      load();
    } catch (er) {
      toast(errMsg(er), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (err)
    return (
      <ErrorBox
        message={err}
        onRetry={() => {
          setErr('');
          load();
        }}
      />
    );
  if (!f) return <Spinner />;

  return (
    <>
      <PageHeader title="Settings" subtitle="Business details and preferences" />
      <form
        onSubmit={save}
        className="card grid max-w-3xl gap-4 p-5 sm:grid-cols-2 sm:p-6"
      >
        <Field label="Business name">
          <input
            className="input"
            required
            maxLength={100}
            disabled={!editable}
            value={f.businessName}
            onChange={(e) => setF({ ...f, businessName: e.target.value })}
          />
        </Field>
        <Field label="Currency">
          <select
            className="input"
            disabled={!editable}
            value={f.currency}
            onChange={(e) => setF({ ...f, currency: e.target.value })}
          >
            {['INR', 'USD', 'EUR', 'GBP', 'AED'].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label="Contact email">
          <input
            className="input"
            type="email"
            maxLength={120}
            disabled={!editable}
            value={f.contactEmail || ''}
            onChange={(e) => setF({ ...f, contactEmail: e.target.value })}
          />
        </Field>
        <label className="flex items-center gap-2 pt-6 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-mocha"
            disabled={!editable}
            checked={!!f.lowStockNotify}
            onChange={(e) => setF({ ...f, lowStockNotify: e.target.checked })}
          />{' '}
          Show low-stock alerts
        </label>
        <div className="sm:col-span-2">
          <Field label="Expense categories" hint="Separate with commas">
            <textarea
              className="input"
              rows={2}
              disabled={!editable}
              placeholder={DEFAULT_CATS.join(', ')}
              value={f.cats}
              onChange={(e) => setF({ ...f, cats: e.target.value })}
            />
          </Field>
        </div>
        {editable && (
          <div className="sm:col-span-2">
            <button className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        )}
      </form>
    </>
  );
}