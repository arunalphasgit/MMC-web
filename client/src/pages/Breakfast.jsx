import { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Pencil, Plus, Sandwich, Soup, CupSoda, Trash2 } from 'lucide-react';
import api, { errMsg, money } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { Confirm, Empty, ErrorBox, Field, Modal, Spinner, useToast } from '../components/ui.jsx';

const BASE = import.meta.env.VITE_API_URL || '/api/v1';
const BLANK = { name: '', price: '', category: 'Breakfast', stock: 50, description: '', active: true };
const accent = 'btn bg-latte text-espresso hover:bg-espresso hover:text-cream focus-visible:ring-latte';
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function Photo({ p }) {
  const [failed, setFailed] = useState(false);
  if (p.image && !failed)
    return <img src={`${BASE}/products/${p._id}/image?v=${p.image}`} alt={p.name} onError={() => setFailed(true)} className="aspect-[4/3] w-full object-cover" />;
  const Icon = /sandwich/i.test(p.name) ? Sandwich : /colada|shake|juice|smoothie/i.test(p.name) ? CupSoda : Soup;
  return (
    <div className="grid aspect-[4/3] w-full place-items-center bg-gradient-to-br from-[#F3E9D2] to-sand">
      <span className="grid h-20 w-20 place-items-center rounded-full bg-white/80 text-latte shadow-soft"><Icon size={38} strokeWidth={1.5} /></span>
    </div>
  );
}

function ProductForm({ product, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState(product._id ? { ...BLANK, ...product } : BLANK);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const id = useRef(product._id); // remembered so a failed image upload never creates a second product
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const pick = (e) => {
    const x = e.target.files[0];
    if (x && x.size > 3 * 1024 * 1024) { e.target.value = ''; return toast('Image must be 3 MB or smaller', 'error'); }
    setFile(x || null); setPreview('');
    if (x) { const r = new FileReader(); r.onload = () => setPreview(r.result); r.readAsDataURL(x); }
  };

  const save = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!(Number(f.price) > 0)) return toast('Selling price must be more than 0', 'error');
    setBusy(true);
    try {
      const body = { name: f.name.trim(), category: f.category.trim() || 'Breakfast', price: Number(f.price), stock: Number(f.stock), description: f.description || '', active: f.active };
      if (id.current) await api.put(`/products/${id.current}`, body);
      else {
        const sku = `BF-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
        id.current = (await api.post('/products', { ...body, sku })).data.data._id;
      }
      if (file) { const fd = new FormData(); fd.append('image', file); await api.post(`/products/${id.current}/image`, fd); }
      toast(product._id ? 'Product updated' : 'Product saved');
      onSaved(); onClose();
    } catch (err) { toast(errMsg(err), 'error'); onSaved(); } finally { setBusy(false); }
  };

  return (
    <Modal open title={product._id ? 'Edit product' : 'Add new product'} onClose={onClose}>
      <form onSubmit={save} className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><Field label="Product name"><input className="input" required maxLength={100} value={f.name} onChange={set('name')} /></Field></div>
        <div className="col-span-2"><Field label="Product image" hint="JPG, PNG or WEBP, up to 3 MB"><input type="file" accept="image/jpeg,image/png,image/webp" className="input" onChange={pick} /></Field>
          {preview && <img src={preview} alt="Selected product" className="mt-2 h-32 w-full rounded-xl object-cover" />}</div>
        <Field label="Selling price (₹)"><input className="input" type="number" min="0.01" step="0.01" required value={f.price} onChange={set('price')} /></Field>
        <Field label="Stock quantity"><input className="input" type="number" min="0" step="1" required value={f.stock} onChange={set('stock')} /></Field>
        <div className="col-span-2"><Field label="Category"><input className="input" maxLength={60} value={f.category} onChange={set('category')} /></Field></div>
        <div className="col-span-2"><Field label="Description"><textarea className="input" rows={3} maxLength={500} value={f.description} onChange={set('description')} /></Field></div>
        <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Active (can be ordered)</label>
        <button className={`${accent} col-span-2`} disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button>
      </form>
    </Modal>
  );
}

export default function Breakfast() {
  const { can, settings } = useAuth();
  const toast = useToast();
  const cash = (n) => money(n, settings.currency);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cart, setCart] = useState({});
  const [customer, setCustomer] = useState('');
  const [type, setType] = useState('amount');
  const [value, setValue] = useState('');
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const canSell = can('sales', 'create');

  const load = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/products', { params: { category: 'Breakfast', limit: 100, sort: 'createdAt' } });
      setProducts(data.data.items);
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const closeForm = useCallback(() => setForm(null), []);

  // Quantities are clamped to 0..stock, so they can never go negative or exceed stock.
  const setQty = (p, n) => setCart((c) => ({ ...c, [p._id]: Math.max(0, Math.min(p.stock, n)) }));
  const lines = products.filter((p) => p.active).map((p) => ({ ...p, qty: Math.min(cart[p._id] || 0, p.stock) })).filter((p) => p.qty > 0);
  const totalQty = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = round2(lines.reduce((s, l) => s + l.qty * l.price, 0));
  const entered = Number(value) || 0;
  const discount = round2(type === 'percent' ? (subtotal * entered) / 100 : entered);
  const invalid = entered < 0 || (type === 'percent' && entered > 100) || discount > subtotal;
  const total = invalid ? subtotal : round2(subtotal - discount);

  const confirm = async () => {
    if (lock.current || !lines.length || invalid) return;
    lock.current = true; setBusy(true);
    try {
      const { data } = await api.post('/sales', {
        customerName: customer.trim() || 'Walk-in customer',
        items: lines.map((l) => ({ productId: l._id, qty: l.qty })),
        discount,
        notes: type === 'percent' && entered ? `Breakfast order, ${entered}% discount` : 'Breakfast order',
      });
      toast(`Order confirmed: ${data.data.invoiceNo}, ${cash(data.data.total)}`);
      setCart({}); setCustomer(''); setValue('');
    } catch (e) { toast(errMsg(e), 'error'); }
    finally { await load(); lock.current = false; setBusy(false); }
  };

  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/products/${del._id}`); toast('Product deleted'); setDel(null); await load(); }
    catch (e) { toast(errMsg(e), 'error'); } finally { setBusy(false); }
  };

  const step = 'grid h-10 w-10 place-items-center rounded-full border border-latte/30 text-latte transition hover:bg-espresso hover:text-cream disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-latte';

  return (
    <div className="space-y-8 text-[#2E2A22]" style={{ fontFamily: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif" }}>
      <header className="flex flex-col gap-4 rounded-3xl bg-latte p-6 text-espresso sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-3xl font-extrabold">Healthy foods</h1><p className="text-sm font-medium">Manage your breakfast products and orders.</p></div>
        {can('products', 'create') && <button className="btn bg-cream text-espresso hover:bg-espresso hover:text-cream" onClick={() => setForm({})}><Plus size={18} /> Add New Product</button>}
      </header>

      <section aria-labelledby="catalogue">
        <h2 id="catalogue" className="mb-4 text-xl font-bold">Product catalogue</h2>
        {loading ? <Spinner /> : error ? <ErrorBox message={error} onRetry={load} /> : !products.length ? <Empty text="No breakfast products yet. Add your first product to start taking orders." /> : (
          <ul className="grid grid-cols-1 gap-4 min-[440px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => {
              const qty = Math.min(cart[p._id] || 0, p.stock);
              const off = !p.active || p.stock < 1 || !canSell || busy;
              return (
                <li key={p._id} className={`flex flex-col overflow-hidden rounded-3xl border bg-[#FFFCF4] shadow-soft transition hover:-translate-y-1 hover:shadow-card ${qty ? 'border-latte ring-2 ring-latte/30' : 'border-[#EBDFC6]'} ${p.active ? '' : 'opacity-60'}`}>
                  <Photo key={p.image || 'none'} p={p} />
                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="min-w-0 break-words font-bold leading-snug">{p.name}</h3>
                        <div className="flex shrink-0">
                          {can('products', 'update') && <button className="rounded-lg p-1.5 hover:bg-sand" onClick={() => setForm(p)} aria-label={`Edit ${p.name}`}><Pencil size={15} /></button>}
                          {can('products', 'delete') && <button className="rounded-lg p-1.5 text-red-700 hover:bg-red-50" onClick={() => setDel(p)} aria-label={`Delete ${p.name}`}><Trash2 size={15} /></button>}
                        </div>
                      </div>
                      <p className="text-xs text-[#6B6252]">{p.category}, {!p.active ? 'inactive' : p.stock < 1 ? 'out of stock' : `${p.stock} in stock`}</p>
                      {p.description && <p className="mt-1 line-clamp-2 text-xs text-[#6B6252]">{p.description}</p>}
                    </div>
                    <p className="mt-auto text-xl font-extrabold text-mocha">{cash(p.price)}</p>
                    <div className="flex items-center justify-between">
                      <button className={step} disabled={off || qty === 0} onClick={() => setQty(p, qty - 1)} aria-label={`Decrease ${p.name}`}><Minus size={16} /></button>
                      <div className="text-center"><p className="text-lg font-bold" aria-live="polite">{qty}</p>{qty > 0 && <p className="text-xs">{cash(qty * p.price)}</p>}</div>
                      <button className={step} disabled={off || qty >= p.stock} onClick={() => setQty(p, qty + 1)} aria-label={`Increase ${p.name}`}><Plus size={16} /></button>
                    </div>
                    <button className={qty ? 'btn bg-sand text-mocha hover:bg-espresso hover:text-cream' : accent} disabled={off} onClick={() => setQty(p, qty ? 0 : 1)}>{qty ? 'Remove from order' : 'Add to order'}</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="summary" className="rounded-3xl border border-[#EBDFC6] bg-[#F8F1E0] p-5 sm:p-6">
        <h2 id="summary" className="mb-4 text-xl font-bold">Order summary</h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            {lines.length ? (
              <ul className="space-y-1 text-sm">{lines.map((l) => <li key={l._id} className="flex justify-between gap-3"><span>{l.name} × {l.qty}</span><span>{cash(l.qty * l.price)}</span></li>)}</ul>
            ) : <p className="text-sm text-[#6B6252]">Use the + button on a product to start an order.</p>}
            <Field label="Customer name" hint="Left empty, it is saved as Walk-in customer"><input className="input" maxLength={100} value={customer} onChange={(e) => setCustomer(e.target.value)} /></Field>
            <Field label="Discount">
              <div className="flex gap-2">
                <select className="input !w-24" value={type} onChange={(e) => setType(e.target.value)} aria-label="Discount type"><option value="amount">₹</option><option value="percent">%</option></select>
                <input className="input" type="number" min="0" step="0.01" placeholder="0" value={value} onChange={(e) => setValue(e.target.value)} aria-label="Discount value" />
              </div>
            </Field>
            {invalid && <p className="text-sm text-red-700" role="alert">Discount must be between 0 and the subtotal (or 100%).</p>}
          </div>
          <div className="flex flex-col gap-3 rounded-2xl bg-white p-5">
            {[['Total products', products.filter((p) => p.active).length], ['Total quantity', totalQty], ['Subtotal', cash(subtotal)], ['Discount', `− ${cash(invalid ? 0 : discount)}`]].map(([k, v]) => (
              <div key={k} className="flex justify-between text-sm"><span>{k}</span><b>{v}</b></div>
            ))}
            <div className="flex items-end justify-between border-t border-[#EBDFC6] pt-3"><span className="font-bold">Final total</span><b className="text-3xl font-extrabold text-mocha">{cash(total)}</b></div>
            {canSell && <button className={`${accent} mt-auto py-3`} disabled={busy || !lines.length || invalid} onClick={confirm}>{busy ? 'Please wait…' : 'Confirm Order / Create Sale'}</button>}
          </div>
        </div>
      </section>

      {form && <ProductForm product={form} onClose={closeForm} onSaved={load} />}
      <Confirm open={!!del} title="Delete product" message={`Delete "${del?.name}"? Past sales keep their records.`} busy={busy} yes="Delete" onYes={remove} onNo={() => setDel(null)} />
    </div>
  );
}