import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createApp } from '../server/app.js';

test('catalogue, inventory, persisted orders and admin operations use the API', async (context) => {
  const directory = mkdtempSync(join(tmpdir(), 'dashora-storefront-'));
  const { app, close } = createApp({
    databasePath: join(directory, 'test.sqlite'),
    production: false,
    adminEmail: 'admin@example.com',
    adminPassword: 'a-strong-admin-password',
  });
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  context.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    close();
    rmSync(directory, { recursive: true, force: true });
  });

  async function send(path, { method = 'GET', body, cookie, csrf = true } = {}) {
    const headers = { origin: baseUrl };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (cookie) headers.cookie = cookie;
    if (csrf) headers['x-dashora-request'] = '1';
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      response,
      data: response.status === 204 ? null : await response.json(),
      cookie: response.headers.get('set-cookie')?.split(';', 1)[0] ?? cookie,
    };
  }

  const catalogue = await send('/api/products?category=dairy');
  assert.equal(catalogue.response.status, 200);
  assert.ok(catalogue.data.products.length > 0);
  assert.ok(catalogue.data.products.every((product) => product.category === 'dairy' && product.stock === 50));
  const inventory = await send('/api/inventory');
  assert.equal(inventory.data.inventory.length, 24);

  const blockedOrder = await send('/api/orders', {
    method: 'POST',
    csrf: false,
    body: { customer: 'Aanya Mehta', phone: '9876543210', address: '10 Example Street', items: [{ id: 'milk', quantity: 2 }] },
  });
  assert.equal(blockedOrder.response.status, 403);

  const placed = await send('/api/orders', {
    method: 'POST',
    body: {
      customer: 'Aanya Mehta',
      phone: '9876543210',
      address: '10 Example Street, Bengaluru',
      items: [{ id: 'milk', quantity: 2, price: 1 }],
    },
  });
  assert.equal(placed.response.status, 201);
  assert.equal(placed.data.order.totals.subtotal, 58);
  assert.equal(placed.data.order.totals.total, 93);

  const unauthorized = await send('/api/admin/orders');
  assert.equal(unauthorized.response.status, 401);
  const badLogin = await send('/api/admin/login', {
    method: 'POST',
    body: { email: 'admin@example.com', password: 'wrong-password' },
  });
  assert.equal(badLogin.response.status, 401);
  const loggedIn = await send('/api/admin/login', {
    method: 'POST',
    body: { email: 'admin@example.com', password: 'a-strong-admin-password' },
  });
  assert.equal(loggedIn.response.status, 200);
  assert.match(loggedIn.response.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);

  const orders = await send('/api/admin/orders', { cookie: loggedIn.cookie });
  assert.equal(orders.data.orders.length, 1);
  assert.equal(orders.data.orders[0].status, 'pending');
  assert.equal(orders.data.orders[0].items[0].count, 2);

  const invalidTransition = await send(`/api/admin/orders/${placed.data.order.id}`, {
    method: 'PATCH',
    cookie: loggedIn.cookie,
    body: { status: 'delivered' },
  });
  assert.equal(invalidTransition.response.status, 400);

  const changedStatus = await send(`/api/admin/orders/${placed.data.order.id}`, {
    method: 'PATCH',
    cookie: loggedIn.cookie,
    body: { status: 'cancelled' },
  });
  assert.equal(changedStatus.response.status, 200);
  const restoredMilk = await send('/api/products/milk');
  assert.equal(restoredMilk.data.product.stock, 50);

  const reopened = await send(`/api/admin/orders/${placed.data.order.id}`, {
    method: 'PATCH',
    cookie: loggedIn.cookie,
    body: { status: 'pending' },
  });
  assert.equal(reopened.response.status, 200);
  assert.equal((await send('/api/products/milk')).data.product.stock, 48);
  await send(`/api/admin/orders/${placed.data.order.id}`, {
    method: 'PATCH',
    cookie: loggedIn.cookie,
    body: { status: 'cancelled' },
  });

  const changedStock = await send('/api/admin/inventory/milk', {
    method: 'PATCH',
    cookie: loggedIn.cookie,
    body: { available: 12 },
  });
  assert.equal(changedStock.response.status, 200);
  assert.equal((await send('/api/products/milk')).data.product.stock, 12);

  const invalidProduct = await send('/api/admin/products', {
    method: 'POST',
    cookie: loggedIn.cookie,
    body: { id: 'Invalid ID', name: 'New product', category: 'vegetables', quantity: '1 kg', price: 20, stock: 5 },
  });
  assert.equal(invalidProduct.response.status, 400);

  const createdProduct = await send('/api/admin/products', {
    method: 'POST',
    cookie: loggedIn.cookie,
    body: { id: 'fresh-carrots', name: 'Fresh Carrots', category: 'vegetables', quantity: '500 g', price: 45, stock: 8, emoji: '🥕' },
  });
  assert.equal(createdProduct.response.status, 201);
  const newProduct = await send('/api/products/fresh-carrots');
  assert.equal(newProduct.data.product.price, 45);
  assert.equal(newProduct.data.product.stock, 8);

  const summary = await send('/api/admin/summary', { cookie: loggedIn.cookie });
  assert.equal(summary.data.summary.totalOrders, 1);
  assert.equal(summary.data.summary.activeProducts, 25);
});
