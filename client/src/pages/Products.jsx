import DataPage from '../components/DataPage.jsx';
import { Badge } from '../components/ui.jsx';
import { money } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

export default function Products() {
  const { settings } = useAuth(); const cur = settings.currency;
  return (
    <DataPage title="Products" subtitle="Items, prices and stock" endpoint="/products" module="products" singular="product" searchHint="Search name, SKU or category…"
      defaults={{ category: 'General', cost: 0, stock: 0, lowStockThreshold: 5, active: true }}
      columns={[
        { key: 'name', label: 'Name', sortable: true }, { key: 'sku', label: 'SKU' }, { key: 'category', label: 'Category' },
        { key: 'price', label: 'Price', sortable: true, render: (r) => money(r.price, cur) },
        { key: 'stock', label: 'Stock', sortable: true, render: (r) => <Badge tone={r.stock === 0 ? 'red' : r.stock <= r.lowStockThreshold ? 'yellow' : 'green'}>{r.stock}</Badge> },
        { key: 'active', label: 'Status', render: (r) => <Badge tone={r.active ? 'green' : 'gray'}>{r.active ? 'active' : 'inactive'}</Badge> },
      ]}
      fields={[
        { name: 'name', label: 'Name', type: 'text', required: true, full: true }, { name: 'sku', label: 'SKU', type: 'text', required: true }, { name: 'category', label: 'Category', type: 'text' },
        { name: 'price', label: 'Selling price', type: 'number', required: true }, { name: 'cost', label: 'Cost price', type: 'number' },
        { name: 'stock', label: 'Stock quantity', type: 'number', step: 1 }, { name: 'lowStockThreshold', label: 'Low-stock alert at', type: 'number', step: 1 },
        { name: 'active', label: 'Active (can be sold)', type: 'checkbox' },
      ]} />
  );
}
