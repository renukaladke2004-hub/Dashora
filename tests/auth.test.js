import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createApp } from '../server/app.js';

const profile = {
  name: 'Aanya Mehta',
  email: 'Aanya@example.com',
  phone: '9876543210',
  address: '10 Example Street, Bengaluru',
  password: 'a-strong-password-123',
};

test('customers can register, sign in, manage a profile and change their password', async (context) => {
  const directory = mkdtempSync(join(tmpdir(), 'dashora-auth-'));
  const { app, close } = createApp({ databasePath: join(directory, 'test.sqlite'), production: false });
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
    const setCookie = response.headers.get('set-cookie');
    return {
      response,
      data: response.status === 204 ? null : await response.json(),
      cookie: setCookie?.split(';', 1)[0] ?? cookie,
    };
  }

  const blocked = await send('/api/auth/register', { method: 'POST', body: profile, csrf: false });
  assert.equal(blocked.response.status, 403);

  const registered = await send('/api/auth/register', { method: 'POST', body: profile });
  assert.equal(registered.response.status, 201);
  assert.equal(registered.data.customer.email, 'aanya@example.com');
  assert.ok(registered.cookie.startsWith('dashora.sid='));
  assert.match(registered.response.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  assert.equal(JSON.stringify(registered.data).includes('password'), false);

  const duplicate = await send('/api/auth/register', { method: 'POST', body: profile });
  assert.equal(duplicate.response.status, 409);

  const session = await send('/api/auth/me', { cookie: registered.cookie });
  assert.equal(session.data.customer.name, 'Aanya Mehta');

  const invalidProfile = await send('/api/auth/profile', {
    method: 'PATCH',
    cookie: registered.cookie,
    body: { name: 'Aanya Mehta', phone: '123', address: '' },
  });
  assert.equal(invalidProfile.response.status, 400);

  const updated = await send('/api/auth/profile', {
    method: 'PATCH',
    cookie: registered.cookie,
    body: { name: 'Aanya M.', phone: '9123456789', address: '2 Market Road, Bengaluru' },
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.data.customer.phone, '9123456789');

  const wrongPassword = await send('/api/auth/login', {
    method: 'POST',
    body: { email: profile.email, password: 'incorrect-password' },
  });
  assert.equal(wrongPassword.response.status, 401);

  const shortPassword = await send('/api/auth/password', {
    method: 'PATCH',
    cookie: registered.cookie,
    body: { currentPassword: profile.password, newPassword: 'short' },
  });
  assert.equal(shortPassword.response.status, 400);

  const changedPassword = await send('/api/auth/password', {
    method: 'PATCH',
    cookie: registered.cookie,
    body: { currentPassword: profile.password, newPassword: 'an-even-stronger-password-456' },
  });
  assert.equal(changedPassword.response.status, 200);

  const signedOutOldSession = await send('/api/auth/me', { cookie: registered.cookie });
  assert.equal(signedOutOldSession.data.customer, null);

  const signedIn = await send('/api/auth/login', {
    method: 'POST',
    body: { email: profile.email, password: 'an-even-stronger-password-456' },
  });
  assert.equal(signedIn.response.status, 200);

  const logout = await send('/api/auth/logout', { method: 'POST', cookie: signedIn.cookie, body: {} });
  assert.equal(logout.response.status, 204);
  const signedOut = await send('/api/auth/me', { cookie: signedIn.cookie });
  assert.equal(signedOut.data.customer, null);
});
