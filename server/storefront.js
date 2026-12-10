import { randomUUID } from 'node:crypto';
import { Router } from 'express';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[6-9]\d{9}$/;
const FREE_DELIVERY_THRESHOLD = 499;
const DELIVERY_FEE = 35;
const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
const ORDER_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: ['pending'],
};

function publicProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    quantity: row.quantity,
    price: row.price,
    ...(row.original_price === null ? {} : { originalPrice: row.original_price }),
    image: row.image,
    emoji: row.emoji,
    ...(row.badge ? { badge: row.badge } : {}),
    stock: row.stock,
  };
}

function validateOrder(input) {
  const customer = typeof input.customer === 'string' ? input.customer.trim().replace(/\s+/g, ' ') : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const address = typeof input.address === 'string' ? input.address.trim() : '';
  const items = input.items;
  if (customer.length < 2 || customer.length > 70) return 'Enter a name between 2 and 70 characters.';
  if (!PHONE_PATTERN.test(phone)) return 'Enter a valid 10-digit Indian mobile number.';
  if (address.length < 8 || address.length > 250) return 'Enter a delivery address between 8 and 250 characters.';
  if (!Array.isArray(items) || items.length < 1 || items.length > 50) return 'Add between 1 and 50 products to the order.';
  const productIds = new Set();
  for (const item of items) {
    if (
      !item || typeof item.id !== 'string' || item.id.length > 80 || productIds.has(item.id)
      || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 50
    ) return 'Each product must have a unique ID and a quantity between 1 and 50.';
    productIds.add(item.id);
  }
  return null;
}

export function createProductRouter(database) {
  const router = Router();

  router.get('/', (request, response) => {
    const category = typeof request.query.category === 'string' ? request.query.category.trim() : '';
    const query = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 100) : '';
    let rows = database.prepare('SELECT * FROM products WHERE active = 1 ORDER BY name COLLATE NOCASE').all();
    if (category) rows = rows.filter((product) => product.category === category);
    if (query) {
      const normalized = query.toLowerCase();
      rows = rows.filter((product) => `${product.name} ${product.category}`.toLowerCase().includes(normalized));
    }
    response.json({ products: rows.map(publicProduct) });
  });

  router.get('/:productId', (request, response) => {
    const product = database.prepare('SELECT * FROM products WHERE id = ? AND active = 1').get(request.params.productId);
    if (!product) return response.status(404).json({ error: 'Product not found.' });
    response.json({ product: publicProduct(product) });
  });

  return router;
}

export function createInventoryRouter(database) {
  const router = Router();
  router.get('/', (_request, response) => {
    const inventory = database.prepare(`
      SELECT id AS productId, name, stock AS available, updated_at AS updatedAt
      FROM products WHERE active = 1 ORDER BY name COLLATE NOCASE
    `).all();
    response.json({ inventory });
  });
  return router;
}

export function createOrderRouter(database, { appOrigin } = {}) {
  const router = Router();
  const insertOrder = database.prepare(`
    INSERT INTO orders (id, customer_name, phone, address, subtotal, delivery, total, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const findProduct = database.prepare('SELECT * FROM products WHERE id = ? AND active = 1');
  const decrementStock = database.prepare('UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ? AND stock >= ?');
  const insertItem = database.prepare(`
    INSERT INTO order_items (order_id, product_id, name, quantity, price, count, image, emoji)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  router.post('/', (request, response, next) => {
    const origin = request.get('origin');
    if (
      !request.is('application/json')
      || request.get('x-dashora-request') !== '1'
      || !origin
      || origin === 'null'
      || (appOrigin && origin !== appOrigin)
    ) return response.status(403).json({ error: 'This request could not be verified. Refresh the page and try again.' });

    const validationError = validateOrder(request.body ?? {});
    if (validationError) return response.status(400).json({ error: validationError });

    const { customer, phone, address, items } = request.body;
    const orderItems = [];
    let subtotal = 0;
    for (const item of items) {
      const product = findProduct.get(item.id);
      if (!product) return response.status(400).json({ error: `Product ${item.id} is unavailable.` });
      if (product.stock < item.quantity) {
        return response.status(409).json({ error: `${product.name} has only ${product.stock} left in stock.` });
      }
      subtotal += product.price * item.quantity;
      orderItems.push({ ...product, count: item.quantity });
    }

    const delivery = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const id = `DAS-${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
    const timestamp = new Date().toISOString();
    try {
      database.exec('BEGIN IMMEDIATE');
      insertOrder.run(id, customer.trim().replace(/\s+/g, ' '), phone.trim(), address.trim(), subtotal, delivery, subtotal + delivery, timestamp, timestamp);
      for (const item of orderItems) {
        const updated = decrementStock.run(item.count, timestamp, item.id, item.count);
        if (updated.changes !== 1) {
          database.exec('ROLLBACK');
          return response.status(409).json({ error: `${item.name} is no longer available in the requested quantity.` });
        }
        insertItem.run(id, item.id, item.name, item.quantity, item.price, item.count, item.image, item.emoji);
      }
      database.exec('COMMIT');
    } catch (error) {
      if (database.isTransaction) database.exec('ROLLBACK');
      return next(error);
    }

    response.status(201).json({
      order: {
        id,
        customer: customer.trim().replace(/\s+/g, ' '),
        phone: phone.trim(),
        address: address.trim(),
        items: orderItems.map((item) => ({
          id: item.id,
          name: item.name,
          quantity: item.count,
          unit: item.quantity,
          price: item.price,
          image: item.image,
          emoji: item.emoji,
        })),
        totals: { subtotal, delivery, total: subtotal + delivery },
        status: 'pending',
        placedAt: timestamp,
      },
    });
  });

  return router;
}

export function listOrders(database) {
  const orders = database.prepare('SELECT * FROM orders ORDER BY created_at DESC').all();
  const findItems = database.prepare('SELECT product_id AS id, name, quantity, price, count, image, emoji FROM order_items WHERE order_id = ?');
  return orders.map((order) => ({
    id: order.id,
    customer: order.customer_name,
    phone: order.phone,
    address: order.address,
    status: order.status,
    items: findItems.all(order.id).map((item) => ({ ...item, quantity: item.count, unit: item.quantity })),
    totals: { subtotal: order.subtotal, delivery: order.delivery, total: order.total },
    placedAt: order.created_at,
    updatedAt: order.updated_at,
  }));
}

export function updateOrderStatus(database, orderId, status) {
  if (!ORDER_STATUSES.includes(status)) return { error: 'Choose a valid order status.' };
  const current = database.prepare('SELECT id, status FROM orders WHERE id = ?').get(orderId);
  if (!current) return null;
  if (current.status === status) return { order: current };
  if (!ORDER_TRANSITIONS[current.status].includes(status)) {
    return { error: `An order cannot move from ${current.status.replaceAll('_', ' ')} to ${status.replaceAll('_', ' ')}.` };
  }

  const timestamp = new Date().toISOString();
  try {
    database.exec('BEGIN IMMEDIATE');
    const items = database.prepare('SELECT product_id, count, name FROM order_items WHERE order_id = ?').all(orderId);
    if (status === 'cancelled' && current.status !== 'cancelled') {
      const restoreStock = database.prepare('UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ?');
      for (const item of items) restoreStock.run(item.count, timestamp, item.product_id);
    } else if (current.status === 'cancelled' && status !== 'cancelled') {
      const findProduct = database.prepare('SELECT stock, active FROM products WHERE id = ?');
      const decrement = database.prepare('UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ? AND stock >= ? AND active = 1');
      for (const item of items) {
        const product = findProduct.get(item.product_id);
        if (!product || !product.active || product.stock < item.count) {
          database.exec('ROLLBACK');
          return { error: `${item.name} does not have enough stock to reopen this order.` };
        }
        decrement.run(item.count, timestamp, item.product_id, item.count);
      }
    }
    database.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, timestamp, orderId);
    database.exec('COMMIT');
  } catch (error) {
    if (database.isTransaction) database.exec('ROLLBACK');
    throw error;
  }
  return { order: database.prepare('SELECT id, status FROM orders WHERE id = ?').get(orderId) };
}
