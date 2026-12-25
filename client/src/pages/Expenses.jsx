import DataPage from '../components/DataPage.jsx';
import { dateFmt, money } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function Expenses() {
  const { settings } = useAuth(); const cur = settings.currency; const cats = settings.expenseCategories;
  return (
    <DataPage title="Expenses" subtitle="Business spending with receipts" endpoint="/expenses" module="expenses" singular="expense" receipts searchHint="Search title, vendor or category…"
      defaults={{ date: new Date().toISOString().slice(0, 10) }} filters={[{ name: 'category', label: 'Category', options: cats }]}
      columns={[
        { key: 'date', label: 'Date', sortable: true, render: (r) => dateFmt(r.date) }, { key: 'title', label: 'Title', sortable: true },
        { key: 'category', label: 'Category' }, { key: 'vendor', label: 'Vendor' },
        { key: 'amount', label: 'Amount', sortable: true, render: (r) => <b>{money(r.amount, cur)}</b> },
      ]}
      fields={[
        { name: 'title', label: 'Title', type: 'text', required: true, full: true }, { name: 'category', label: 'Category', type: 'select', options: cats, required: true },
        { name: 'amount', label: 'Amount', type: 'number', required: true }, { name: 'date', label: 'Date', type: 'date' }, { name: 'vendor', label: 'Vendor', type: 'text' },
        { name: 'notes', label: 'Notes', type: 'textarea' },
      ]} />
  );
}
