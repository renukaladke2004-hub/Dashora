import { randomBytes, createHash, randomUUID } from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { hashPassword, verifyPassword } from './passwords.js';

const SESSION_COOKIE = 'dashora.sid';
const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[6-9]\d{9}$/;

function publicCustomer(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    createdAt: row.created_at,
  };
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function validateProfile(input, { registration = false } = {}) {
  const name = cleanText(input.name).replace(/\s+/g, ' ');
  const email = cleanText(input.email).toLowerCase();
  const phone = cleanText(input.phone).replace(/\s+/g, '');
  const address = cleanText(input.address);
  const errors = {};

  if (name.length < 2 || name.length > 70) errors.name = 'Enter a name between 2 and 70 characters.';
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';
  if (!PHONE_PATTERN.test(phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  if (address.length > 250) errors.address = 'Address must be 250 characters or fewer.';
  if (registration && (typeof input.password !== 'string' || input.password.length < 12 || input.password.length > 128)) {
    errors.password = 'Use a password between 12 and 128 characters.';
  }

  return { values: { name, email, phone, address }, errors };
}

function validateNewPassword(password) {
  return typeof password === 'string' && password.length >= 12 && password.length <= 128;
}

function tokenDigest(token) {
  return createHash('sha256').update(token).digest('hex');
}

function readSessionToken(request) {
  const cookie = request.headers.cookie;
  if (!cookie) return null;

  const entry = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return entry ? entry.slice(SESSION_COOKIE.length + 1) : null;
}

function cookieOptions(production) {
  return [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    production ? 'Secure' : '',
  ].filter(Boolean);
}

function writeSessionCookie(response, token, production) {
  const value = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_LIFETIME_MS / 1000)}`,
    production ? 'Secure' : '',
  ].filter(Boolean);
  response.setHeader('Set-Cookie', value.join('; '));
}

function clearSessionCookie(response, production) {
  response.setHeader('Set-Cookie', [
    ...cookieOptions(production),
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ].join('; '));
}

function requireSameSiteJson(appOrigin) {
  return function verifyRequest(request, response, next) {
    if (!request.is('application/json') || request.get('x-dashora-request') !== '1') {
      return response.status(403).json({ error: 'This request could not be verified. Refresh the page and try again.' });
    }

    const origin = request.get('origin');
    if (!origin || origin === 'null' || (appOrigin && origin !== appOrigin)) {
      return response.status(403).json({ error: 'This request could not be verified. Refresh the page and try again.' });
    }

    next();
  };
}

export function createAuthRouter(database, { production = false, appOrigin } = {}) {
  const router = Router();
  const verifyRequest = requireSameSiteJson(appOrigin);
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many sign-in attempts. Please wait a little and try again.' },
  });
  const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many accounts were created from this connection. Please try again later.' },
  });

  const findCustomerById = database.prepare('SELECT * FROM customers WHERE id = ?');
  const findSession = database.prepare(`
    SELECT customers.*, sessions.token_hash, sessions.expires_at
    FROM sessions
    JOIN customers ON customers.id = sessions.customer_id
    WHERE sessions.token_hash = ?
  `);

  function loadCustomer(request, response, next) {
    const token = readSessionToken(request);
    if (!token) {
      request.customer = null;
      return next();
    }

    const digest = tokenDigest(token);
    const session = findSession.get(digest);
    if (!session || session.expires_at <= Date.now()) {
      database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(digest);
      request.customer = null;
      clearSessionCookie(response, production);
      return next();
    }

    request.sessionTokenHash = digest;
    request.customer = session;
    next();
  }

  function requireCustomer(request, response, next) {
    if (!request.customer) return response.status(401).json({ error: 'Please sign in to continue.' });
    next();
  }

  function issueSession(customerId, response) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = Date.now() + SESSION_LIFETIME_MS;
    database.prepare('INSERT INTO sessions (token_hash, customer_id, expires_at) VALUES (?, ?, ?)')
      .run(tokenDigest(token), customerId, expiresAt);
    writeSessionCookie(response, token, production);
  }

  const insertCustomer = database.prepare(`
    INSERT INTO customers (id, name, email, phone, address, password_salt, password_hash, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  router.use(loadCustomer);

  router.get('/me', (request, response) => {
    response.json({ customer: request.customer ? publicCustomer(request.customer) : null });
  });

  router.post('/register', verifyRequest, registerLimiter, async (request, response) => {
    const { values, errors } = validateProfile(request.body ?? {}, { registration: true });
    if (Object.keys(errors).length) return response.status(400).json({ error: 'Check the details and try again.', fields: errors });

    if (database.prepare('SELECT 1 FROM customers WHERE email = ?').get(values.email)) {
      return response.status(409).json({ error: 'An account with this email already exists. Sign in instead.' });
    }

    const { salt, hash } = await hashPassword(request.body.password);
    const now = new Date().toISOString();
    const id = randomUUID();

    try {
      insertCustomer.run(id, values.name, values.email, values.phone, values.address, salt, hash, now, now);
    } catch (error) {
      if (error.code === 'ERR_SQLITE_CONSTRAINT_UNIQUE') {
        return response.status(409).json({ error: 'An account with this email already exists. Sign in instead.' });
      }
      throw error;
    }

    const customer = findCustomerById.get(id);
    issueSession(id, response);
    response.status(201).json({ customer: publicCustomer(customer) });
  });

  router.post('/login', verifyRequest, authLimiter, async (request, response) => {
    const email = cleanText(request.body?.email).toLowerCase();
    const password = request.body?.password;
    if (email.length > 254 || !EMAIL_PATTERN.test(email) || typeof password !== 'string' || password.length > 128) {
      return response.status(400).json({ error: 'Enter a valid email and password.' });
    }

    const customer = database.prepare('SELECT * FROM customers WHERE email = ?').get(email);
    const validPassword = await verifyPassword(password, customer?.password_salt ?? '00000000000000000000000000000000', customer?.password_hash ?? '0'.repeat(128));

    if (!customer || !validPassword) return response.status(401).json({ error: 'Email or password is incorrect.' });

    issueSession(customer.id, response);
    response.json({ customer: publicCustomer(customer) });
  });

  router.post('/logout', verifyRequest, requireCustomer, (request, response) => {
    database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(request.sessionTokenHash);
    clearSessionCookie(response, production);
    response.status(204).end();
  });

  router.patch('/profile', verifyRequest, requireCustomer, (request, response) => {
    const { values, errors } = validateProfile({
      ...request.customer,
      ...request.body,
    });
    delete errors.email;

    if (Object.keys(errors).length) return response.status(400).json({ error: 'Check your profile details and try again.', fields: errors });

    const updatedAt = new Date().toISOString();
    database.prepare('UPDATE customers SET name = ?, phone = ?, address = ?, updated_at = ? WHERE id = ?')
      .run(values.name, values.phone, values.address, updatedAt, request.customer.id);

    response.json({ customer: publicCustomer(findCustomerById.get(request.customer.id)) });
  });

  router.patch('/password', verifyRequest, requireCustomer, async (request, response) => {
    const { currentPassword, newPassword } = request.body ?? {};
    if (typeof currentPassword !== 'string' || currentPassword.length > 128 || !validateNewPassword(newPassword)) {
      return response.status(400).json({ error: 'Enter your current password and a new password of at least 12 characters.' });
    }

    const customer = request.customer;
    if (!await verifyPassword(currentPassword, customer.password_salt, customer.password_hash)) {
      return response.status(400).json({ error: 'Your current password is incorrect.' });
    }

    const { salt, hash } = await hashPassword(newPassword);
    database.prepare('UPDATE customers SET password_salt = ?, password_hash = ?, updated_at = ? WHERE id = ?')
      .run(salt, hash, new Date().toISOString(), customer.id);
    database.prepare('DELETE FROM sessions WHERE customer_id = ?').run(customer.id);
    issueSession(customer.id, response);
    response.json({ customer: publicCustomer(findCustomerById.get(customer.id)) });
  });

  return router;
}
