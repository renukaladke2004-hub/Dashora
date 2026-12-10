import { useEffect, useState } from 'react';
import { Boxes, LayoutDashboard, LogOut, Package, Plus, Save, ShoppingBag } from 'lucide-react';
import { apiRequest } from '../utils/api.js';
import { formatCurrency } from '../utils/cartUtils.js';
import Logo from '../components/Logo.jsx';

const categories = ['dairy', 'fruits', 'vegetables', 'bakery', 'snacks', 'beverages', 'household', 'personal-care'];
const orderTransitions = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: ['pending'],
};

const emptyProduct = {
  id: '',
  name: '',
  category: 'vegetables',
  quantity: '',
  price: '',
  originalPrice: '',
  stock: '0',
  image: '',
  emoji: '',
  badge: '',
};

function ProductForm({ product, onSave, onCancel, saving }) {
  const [values, setValues] = useState(product ?? emptyProduct);
  const [error, setError] = useState('');

  useEffect(() => setValues(product ?? emptyProduct), [product]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    const body = {
      ...values,
      price: Number(values.price),
      originalPrice: values.originalPrice === '' ? null : Number(values.originalPrice),
      stock: Number(values.stock),
    };
    try {
      await onSave(body);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <form className="admin-product-form" onSubmit={submit}>
      <div className="admin-form-heading">
        <div><span className="eyebrow">{product ? 'EDIT PRODUCT' : 'NEW PRODUCT'}</span><h2>{product ? product.name : 'Add to catalogue'}</h2></div>
        {product && <button className="admin-quiet-button" type="button" onClick={onCancel}>Cancel</button>}
      </div>
      <div className="admin-form-grid">
        <label>Product ID<input required disabled={Boolean(product)} value={values.id} onChange={(event) => setValues({ ...values, id: event.target.value })} placeholder="fresh-carrots" /></label>
        <label>Name<input required maxLength={100} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} placeholder="Fresh carrots" /></label>
        <label>Category<select value={values.category} onChange={(event) => setValues({ ...values, category: event.target.value })}>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
        <label>Pack size<input required maxLength={50} value={values.quantity} onChange={(event) => setValues({ ...values, quantity: event.target.value })} placeholder="500 g" /></label>
        <label>Price (₹)<input required type="number" min="0" max="1000000" step="1" value={values.price} onChange={(event) => setValues({ ...values, price: event.target.value })} /></label>
        <label>Original price (₹)<input type="number" min="0" max="1000000" step="1" value={values.originalPrice ?? ''} onChange={(event) => setValues({ ...values, originalPrice: event.target.value })} /></label>
        <label>Available stock<input required type="number" min="0" max="1000000" step="1" value={values.stock} onChange={(event) => setValues({ ...values, stock: event.target.value })} /></label>
        <label>Emoji<input maxLength={20} value={values.emoji} onChange={(event) => setValues({ ...values, emoji: event.target.value })} placeholder="🥕" /></label>
        <label className="admin-form-wide">Image URL<input type="url" maxLength={500} value={values.image} onChange={(event) => setValues({ ...values, image: event.target.value })} placeholder="https://…" /></label>
        <label className="admin-form-wide">Badge<input maxLength={50} value={values.badge ?? ''} onChange={(event) => setValues({ ...values, badge: event.target.value })} placeholder="10% OFF" /></label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark admin-save-button" type="submit" disabled={saving}><Save size={15} />{saving ? 'Saving…' : product ? 'Save product' : 'Create product'}</button>
    </form>
  );
}

function AdminLogin({ onLogin }) {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    try {
      await onLogin({ email: form.get('email'), password: form.get('password') });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card">
        <Logo />
        <span className="eyebrow">DASHORA ADMINISTRATION</span>
        <h1>Welcome back.</h1>
        <p>Sign in with the administrator credentials configured for this server.</p>
        <form className="admin-login-form" onSubmit={submit}>
          <label>Email address<input name="email" type="email" maxLength={254} autoComplete="username" required /></label>
          <label>Password<input name="password" type="password" maxLength={128} autoComplete="current-password" required /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in to dashboard'}</button>
        </form>
      </section>
    </main>
  );
}

export default function Admin() {
  const [admin, setAdmin] = useState(undefined);
  const [section, setSection] = useState('overview');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [stockDrafts, setStockDrafts] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/admin/me', { signal: controller.signal })
      .then(({ admin: currentAdmin }) => setAdmin(currentAdmin))
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message);
          setAdmin(null);
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!admin) return undefined;
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      apiRequest('/admin/products', { signal: controller.signal }),
      apiRequest('/admin/orders', { signal: controller.signal }),
      apiRequest('/admin/summary', { signal: controller.signal }),
    ]).then(([productData, orderData, summaryData]) => {
      setProducts(productData.products);
      setOrders(orderData.orders);
      setSummary(summaryData.summary);
      setStockDrafts(Object.fromEntries(productData.products.map((product) => [product.id, String(product.stock)])));
      setError('');
    }).catch((requestError) => {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [admin, refresh]);

  async function login(credentials) {
    const { admin: signedInAdmin } = await apiRequest('/admin/login', { method: 'POST', body: credentials });
    setError('');
    setAdmin(signedInAdmin);
  }

  async function logout() {
    try {
      await apiRequest('/admin/logout', { method: 'POST', body: {} });
      setAdmin(null);
      setProducts([]);
      setOrders([]);
      setSummary(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveProduct(product) {
    setSaving(true);
    try {
      await apiRequest(selectedProduct ? `/admin/products/${selectedProduct.id}` : '/admin/products', {
        method: selectedProduct ? 'PATCH' : 'POST',
        body: product,
      });
      setSelectedProduct(null);
      setRefresh((current) => current + 1);
    } finally {
      setSaving(false);
    }
  }

  async function deactivateProduct(productId) {
    if (!window.confirm('Remove this product from the customer catalogue? Existing orders will be kept.')) return;
    try {
      await apiRequest(`/admin/products/${productId}`, { method: 'DELETE', body: {} });
      setRefresh((current) => current + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveStock(productId) {
    try {
      await apiRequest(`/admin/inventory/${productId}`, {
        method: 'PATCH',
        body: { available: Number(stockDrafts[productId]) },
      });
      setRefresh((current) => current + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function changeOrderStatus(orderId, status) {
    try {
      await apiRequest(`/admin/orders/${orderId}`, { method: 'PATCH', body: { status } });
      setRefresh((current) => current + 1);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (admin === undefined) return <main className="admin-loading">Loading administrator session…</main>;
  if (!admin) return <AdminLogin onLogin={login} />;

  const visibleProducts = products.filter((product) => product.active);

  return (
    <main className="admin-page">
      <header className="admin-header page-width">
        <Logo />
        <div className="admin-header-copy"><span className="eyebrow">OPERATIONS</span><strong>{admin.email}</strong></div>
        <a className="admin-store-link" href="/">View store</a>
        <button className="admin-logout" type="button" onClick={logout}><LogOut size={15} />Sign out</button>
      </header>
      <div className="admin-layout page-width">
        <aside className="admin-sidebar">
          <span className="eyebrow">WORKSPACE</span>
          {[
            ['overview', LayoutDashboard, 'Overview'],
            ['catalogue', Package, 'Catalogue'],
            ['inventory', Boxes, 'Inventory'],
            ['orders', ShoppingBag, 'Orders'],
          ].map(([id, Icon, label]) => (
            <button key={id} type="button" className={`admin-nav-item${section === id ? ' active' : ''}`} onClick={() => setSection(id)}><Icon size={17} />{label}{id === 'orders' && <span>{orders.length}</span>}</button>
          ))}
          <div className="admin-sidebar-note"><strong>Storefront API</strong><small>Product catalogue and stock are connected to the public shop.</small></div>
        </aside>
        <section className="admin-content">
          <div className="admin-content-heading">
            <div><span className="eyebrow">DASHORA · MANAGEMENT</span><h1>{section === 'overview' ? 'Overview' : section === 'catalogue' ? 'Product catalogue' : section === 'inventory' ? 'Inventory' : 'Order management'}</h1></div>
            {section === 'catalogue' && <button className="button button-dark" type="button" onClick={() => setSelectedProduct(null)}><Plus size={16} /> Add product</button>}
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          {loading && <p className="admin-muted">Updating dashboard…</p>}
          {section === 'overview' && summary && (
            <>
              <div className="admin-stats">
                <article><span>ACTIVE PRODUCTS</span><strong>{summary.activeProducts}</strong><Package size={18} /></article>
                <article><span>TOTAL ORDERS</span><strong>{summary.totalOrders}</strong><ShoppingBag size={18} /></article>
                <article><span>OPEN ORDERS</span><strong>{summary.openOrders}</strong><Boxes size={18} /></article>
                <article><span>ORDER VALUE</span><strong>{formatCurrency(summary.orderValue)}</strong><LayoutDashboard size={18} /></article>
              </div>
              <div className="admin-panel">
                <div className="admin-panel-heading"><div><span className="eyebrow">LATEST ACTIVITY</span><h2>Recent orders</h2></div><button className="admin-quiet-button" type="button" onClick={() => setSection('orders')}>Manage orders →</button></div>
                <OrderTable orders={orders.slice(0, 5)} onStatusChange={changeOrderStatus} />
              </div>
            </>
          )}
          {section === 'catalogue' && (
            <div className="admin-catalogue-layout">
              <div className="admin-panel admin-product-list">
                <div className="admin-panel-heading"><div><span className="eyebrow">LIVE STOREFRONT</span><h2>{visibleProducts.length} active products</h2></div></div>
                {visibleProducts.map((product) => <article className="admin-product-row" key={product.id}>
                  <span className="admin-product-emoji">{product.emoji || '🛍️'}</span>
                  <span className="admin-product-title"><strong>{product.name}</strong><small>{product.category} · {product.quantity}</small></span>
                  <strong>{formatCurrency(product.price)}</strong>
                  <button className="admin-quiet-button" type="button" onClick={() => setSelectedProduct(product)}>Edit</button>
                  <button className="admin-quiet-button admin-remove-button" type="button" onClick={() => deactivateProduct(product.id)} aria-label={`Remove ${product.name}`}>Remove</button>
                </article>)}
              </div>
              <ProductForm key={selectedProduct?.id ?? 'new'} product={selectedProduct} onSave={saveProduct} onCancel={() => setSelectedProduct(null)} saving={saving} />
            </div>
          )}
          {section === 'inventory' && <div className="admin-panel">
            <div className="admin-panel-heading"><div><span className="eyebrow">LIVE STOCK COUNTS</span><h2>Inventory levels</h2></div></div>
            <div className="admin-inventory-list">{visibleProducts.map((product) => <article className="admin-inventory-row" key={product.id}>
              <span className="admin-product-emoji">{product.emoji || '🛍️'}</span>
              <span className="admin-product-title"><strong>{product.name}</strong><small>{product.category} · {product.quantity}</small></span>
              <label>Available<input type="number" min="0" max="1000000" step="1" value={stockDrafts[product.id] ?? product.stock} onChange={(event) => setStockDrafts({ ...stockDrafts, [product.id]: event.target.value })} /></label>
              <button className="admin-quiet-button" type="button" onClick={() => saveStock(product.id)}>Save stock</button>
            </article>)}</div>
          </div>}
          {section === 'orders' && <div className="admin-panel">
            <div className="admin-panel-heading"><div><span className="eyebrow">CUSTOMER CHECKOUTS</span><h2>{orders.length} orders</h2></div></div>
            <OrderTable orders={orders} onStatusChange={changeOrderStatus} />
          </div>}
        </section>
      </div>
    </main>
  );
}

function OrderTable({ orders, onStatusChange }) {
  if (!orders.length) return <p className="admin-empty">No orders yet. Orders placed through the storefront will appear here.</p>;
  return <div className="admin-orders-list">{orders.map((order) => <article className="admin-order-card" key={order.id}>
    <div className="admin-order-main">
      <div><strong>{order.id}</strong><small>{new Date(order.placedAt).toLocaleString()}</small></div>
      <strong>{formatCurrency(order.totals.total)}</strong>
    </div>
    <div className="admin-order-customer"><strong>{order.customer}</strong><span>{order.phone}</span><span>{order.address}</span></div>
    <div className="admin-order-items">{order.items.map((item) => `${item.name} × ${item.count}`).join(' · ')}</div>
    <label className="admin-status-label">Order status<select value={order.status} onChange={(event) => onStatusChange(order.id, event.target.value)}>{[order.status, ...orderTransitions[order.status]].map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}</select></label>
  </article>)}</div>;
}
