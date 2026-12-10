import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { hashPassword, verifyPassword } from './passwords.js';
import { listOrders, updateOrderStatus } from './storefront.js';

const COOKIE_NAME = 'dashora.admin.sid';
const SESSION_LIFETIME_MS = 8 * 60 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PRODUCT_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/;
const CATEGORIES = new Set(['dairy', 'fruits', 'vegetables', 'bakery', 'snacks', 'beverages', 'household', 'personal-care']);

function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

function requestToken(request) {
  const cookie = request.headers.cookie ?? '';
  const entry = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE_NAME}=`));
  return entry ? decodeURIComponent(entry.slice(COOKIE_NAME.length + 1)) : null;
}

function clearCookie(response, production) {
  response.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${production ? '; Secure' : ''}`);
}

function validRequest(request, response, appOrigin) {
  const origin = request.get('origin');
  if (
    !request.is('application/json')
    || request.get('x-dashora-request') !== '1'
    || !origin
    || origin === 'null'
    || (appOrigin && origin !== appOrigin)
  ) {
    response.status(403).json({ error: 'This request could not be verified. Refresh the page and try again.' });
    return false;
  }
  return true;
}

function parseProduct(input, { partial = false } = {}) {
  const values = {};
  const fields = ['id', 'name', 'category', 'quantity', 'price', 'originalPrice', 'image', 'emoji', 'badge'];
  for (const field of fields) {
    if (partial && !(field in input)) continue;
    values[field] = input[field];
  }
  const errors = {};
  if (!partial || 'id' in input) {
    if (typeof values.id !== 'string' || !PRODUCT_ID_PATTERN.test(values.id)) errors.id = 'Use a lowercase product ID with letters, numbers, and hyphens.';
  }
  if (!partial || 'name' in input) {
    if (typeof values.name !== 'string' || values.name.trim().length < 2 || values.name.trim().length > 100) errors.name = 'Product name must be between 2 and 100 characters.';
    else values.name = values.name.trim();
  }
  if (!partial || 'category' in input) {
    if (typeof values.category !== 'string' || !CATEGORIES.has(values.category)) errors.category = 'Choose a supported product category.';
  }
  if (!partial || 'quantity' in input) {
    if (typeof values.quantity !== 'string' || values.quantity.trim().length < 1 || values.quantity.length > 50) errors.quantity = 'Enter a product size of 1 to 50 characters.';
    else values.quantity = values.quantity.trim();
  }
  if (!partial || 'price' in input) {
    if (!Number.isSafeInteger(values.price) || values.price < 0 || values.price > 1000000) errors.price = 'Enter a price between 0 and 1,000,000.';
  }
  if ('originalPrice' in values && values.originalPrice !== undefined && values.originalPrice !== null) {
    if (!Number.isSafeInteger(values.originalPrice) || values.originalPrice < values.price || values.originalPrice > 1000000) errors.originalPrice = 'Original price must be greater than or equal to the selling price.';
  }
  for (const field of ['image', 'emoji', 'badge']) {
    if (field in values && values[field] !== undefined && values[field] !== null && (typeof values[field] !== 'string' || values[field].length > 500)) {
      errors[field] = `${field} must be a string of 500 characters or fewer.`;
    }
  }
  return { values, errors };
}

export function createAdminRouter(database, {
  production = false,
  appOrigin,
  adminEmail = process.env.ADMIN_EMAIL,
  adminPassword = process.env.ADMIN_PASSWORD,
} = {}) {
  const router = Router();
  const normalizedEmail = typeof adminEmail === 'string' ? adminEmail.trim().toLowerCase() : '';
  const credentialHash = typeof adminPassword === 'string' && adminPassword.length >= 12 && adminPassword.length <= 128
    ? hashPassword(adminPassword, `dashora-admin:${normalizedEmail}`)
    : null;
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many admin sign-in attempts. Please wait and try again.' },
  });

  router.use((request, response, next) => {
    const token = requestToken(request);
    if (!token) {
      request.adminSession = null;
      return next();
    }
    const key = digest(token);
    const session = database.prepare('SELECT * FROM admin_sessions WHERE token_hash = ?').get(key);
    if (!session || session.expires_at <= Date.now()) {
      database.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(key);
      request.adminSession = null;
      clearCookie(response, production);
      return next();
    }
    request.adminSession = { tokenHash: key };
    next();
  });

  const requireAdmin = (request, response, next) => {
    if (!request.adminSession) return response.status(401).json({ error: 'Admin sign-in is required.' });
    next();
  };

  router.get('/me', (request, response) => {
    response.json({ admin: request.adminSession ? { email: normalizedEmail } : null });
  });

  router.post('/login', loginLimiter, async (request, response) => {
    if (!validRequest(request, response, appOrigin)) return;
    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : '';
    const password = request.body?.password;
    if (!normalizedEmail || !credentialHash || !EMAIL_PATTERN.test(normalizedEmail)) {
      return response.status(503).json({ error: 'Admin access is not configured. Set ADMIN_EMAIL and a 12-character ADMIN_PASSWORD.' });
    }
    const expected = await credentialHash;
    const passwordOk = typeof password === 'string' && password.length <= 128
      ? await verifyPassword(password, expected.salt, expected.hash)
      : await verifyPassword('invalid-admin-password', expected.salt, expected.hash);
    const emailOk = Buffer.from(email.padEnd(254).slice(0, 254)).equals(Buffer.from(normalizedEmail.padEnd(254).slice(0, 254)));
    if (!passwordOk || !emailOk) return response.status(401).json({ error: 'Email or password is incorrect.' });

    const token = randomBytes(32).toString('base64url');
    const expiresAt = Date.now() + SESSION_LIFETIME_MS;
    database.prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)').run(digest(token), expiresAt);
    const secure = production ? '; Secure' : '';
    response.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_LIFETIME_MS / 1000)}${secure}`);
    response.json({ admin: { email: normalizedEmail } });
  });

  router.post('/logout', (request, response) => {
    if (!validRequest(request, response, appOrigin)) return;
    if (request.adminSession) database.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(request.adminSession.tokenHash);
    clearCookie(response, production);
    response.status(204).end();
  });

  router.get('/products', requireAdmin, (_request, response) => {
    const products = database.prepare('SELECT * FROM products ORDER BY active DESC, name COLLATE NOCASE').all();
    response.json({ products: products.map(({ original_price, updated_at, ...product }) => ({
      ...product,
      originalPrice: original_price,
      updatedAt: updated_at,
    })) });
  });

  router.post('/products', requireAdmin, (request, response) => {
    if (!validRequest(request, response, appOrigin)) return;
    const { values, errors } = parseProduct(request.body ?? {});
    const stock = request.body?.stock ?? 0;
    if (!Number.isInteger(stock) || stock < 0 || stock > 1000000) errors.stock = 'Stock must be a whole number between 0 and 1,000,000.';
    if (Object.keys(errors).length) return response.status(400).json({ error: 'Check the product details and try again.', fields: errors });
    const now = new Date().toISOString();
    try {
      database.prepare(`
        INSERT INTO products (id, name, category, quantity, price, original_price, image, emoji, badge, stock, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(values.id, values.name, values.category, values.quantity, values.price, values.originalPrice ?? null, values.image ?? '', values.emoji ?? '', values.badge || null, stock, now);
    } catch (error) {
      if (error.code === 'ERR_SQLITE_CONSTRAINT_PRIMARYKEY' || error.code === 'ERR_SQLITE_CONSTRAINT_UNIQUE') {
        return response.status(409).json({ error: 'A product with this ID already exists.' });
      }
      throw error;
    }
    response.status(201).json({ id: values.id });
  });

  router.patch('/products/:productId', requireAdmin, (request, response) => {
    if (!validRequest(request, response, appOrigin)) return;
    const currentProduct = database.prepare('SELECT * FROM products WHERE id = ?').get(request.params.productId);
    if (!currentProduct) return response.status(404).json({ error: 'Product not found.' });
    const input = request.body ?? {};
    const validationInput = {
      ...input,
      price: input.price ?? currentProduct.price,
      originalPrice: Object.hasOwn(input, 'originalPrice') ? input.originalPrice : currentProduct.original_price,
    };
    const { values, errors } = parseProduct(validationInput, { partial: true });
    const stock = request.body?.stock;
    if (stock !== undefined && (!Number.isInteger(stock) || stock < 0 || stock > 1000000)) errors.stock = 'Stock must be a whole number between 0 and 1,000,000.';
    if (Object.keys(errors).length) return response.status(400).json({ error: 'Check the product details and try again.', fields: errors });
    const columns = {
      name: 'name',
      category: 'category',
      quantity: 'quantity',
      price: 'price',
      originalPrice: 'original_price',
      image: 'image',
      emoji: 'emoji',
      badge: 'badge',
    };
    const updates = Object.entries(columns).filter(([field]) => field in values);
    if (stock !== undefined) updates.push(['stock', 'stock']);
    if (updates.length === 0) return response.status(400).json({ error: 'Provide at least one product field to update.' });
    const assignments = [...updates.map(([, column]) => `${column} = ?`), 'updated_at = ?'];
    const parameters = [...updates.map(([field]) => field === 'originalPrice' ? values[field] ?? null : values[field]), new Date().toISOString(), request.params.productId];
    const result = database.prepare(`UPDATE products SET ${assignments.join(', ')} WHERE id = ?`).run(...parameters);
    if (!result.changes) return response.status(404).json({ error: 'Product not found.' });
    response.json({ id: request.params.productId, updated: true });
  });

  router.delete('/products/:productId', requireAdmin, (request, response) => {
    if (!validRequest(request, response, appOrigin)) return;
    const result = database.prepare('UPDATE products SET active = 0, updated_at = ? WHERE id = ? AND active = 1')
      .run(new Date().toISOString(), request.params.productId);
    if (!result.changes) return response.status(404).json({ error: 'Active product not found.' });
    response.status(204).end();
  });

  router.get('/inventory', requireAdmin, (_request, response) => {
    const inventory = database.prepare(`
      SELECT id AS productId, name, stock AS available, updated_at AS updatedAt
      FROM products WHERE active = 1 ORDER BY name COLLATE NOCASE
    `).all();
    response.json({ inventory });
  });

  router.patch('/inventory/:productId', requireAdmin, (request, response) => {
    if (!validRequest(request, response, appOrigin)) return;
    const { available } = request.body ?? {};
    if (!Number.isInteger(available) || available < 0 || available > 1000000) {
      return response.status(400).json({ error: 'Available stock must be a whole number between 0 and 1,000,000.' });
    }
    const result = database.prepare('UPDATE products SET stock = ?, updated_at = ? WHERE id = ? AND active = 1')
      .run(available, new Date().toISOString(), request.params.productId);
    if (!result.changes) return response.status(404).json({ error: 'Active product not found.' });
    response.json({ productId: request.params.productId, available });
  });

  router.get('/orders', requireAdmin, (_request, response) => {
    response.json({ orders: listOrders(database) });
  });

  router.patch('/orders/:orderId', requireAdmin, (request, response) => {
    if (!validRequest(request, response, appOrigin)) return;
    const result = updateOrderStatus(database, request.params.orderId, request.body?.status);
    if (result?.error) return response.status(400).json({ error: result.error });
    if (!result) return response.status(404).json({ error: 'Order not found.' });
    response.json(result);
  });

  router.get('/summary', requireAdmin, (_request, response) => {
    const summary = database.prepare(`
      SELECT
        (SELECT COUNT(*) FROM products WHERE active = 1) AS activeProducts,
        (SELECT COUNT(*) FROM orders) AS totalOrders,
        (SELECT COUNT(*) FROM orders WHERE status IN ('pending', 'confirmed', 'preparing', 'out_for_delivery')) AS openOrders,
        (SELECT COALESCE(SUM(total), 0) FROM orders WHERE status != 'cancelled') AS orderValue
    `).get();
    response.json({ summary });
  });

  return router;
}
