import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { openDatabase } from './database.js';
import { createAuthRouter } from './auth.js';
import { createAdminRouter } from './admin.js';
import { createInventoryRouter, createOrderRouter, createProductRouter } from './storefront.js';

const CONTENT_SECURITY_POLICY = {
  defaultSrc: ["'self'"],
  baseUri: ["'self'"],
  objectSrc: ["'none'"],
  frameAncestors: ["'none'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
  imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'],
  connectSrc: ["'self'"],
  upgradeInsecureRequests: null,
};

export function createApp({
  databasePath = resolve(process.env.DATABASE_PATH ?? 'server/data/dashora.sqlite'),
  production = process.env.NODE_ENV === 'production',
  appOrigin = process.env.APP_ORIGIN,
  adminEmail = process.env.ADMIN_EMAIL,
  adminPassword = process.env.ADMIN_PASSWORD,
} = {}) {
  const database = openDatabase(databasePath);
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === 'true') app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: production ? { directives: CONTENT_SECURITY_POLICY } : false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    strictTransportSecurity: production ? undefined : false,
  }));
  app.use(express.json({ limit: '10kb', strict: true }));
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
  app.use('/api/auth', createAuthRouter(database, { production, appOrigin }));
  app.use('/api/products', createProductRouter(database));
  app.use('/api/inventory', createInventoryRouter(database));
  app.use('/api/orders', createOrderRouter(database, { appOrigin }));
  app.use('/api/admin', createAdminRouter(database, { production, appOrigin, adminEmail, adminPassword }));

  if (production) {
    const buildPath = resolve('dist');
    if (!existsSync(resolve(buildPath, 'index.html'))) {
      database.close();
      throw new Error('Production assets are missing. Run "npm run build" before starting the server.');
    }
    app.use(express.static(buildPath, { index: false, maxAge: '1h' }));
    app.get(/^(?!\/api\/).*/, (_request, response) => response.sendFile(resolve(buildPath, 'index.html')));
  } else {
    app.use('/api', (_request, response) => response.status(404).json({ error: 'API route not found.' }));
  }

  app.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);
    if (error.type === 'entity.too.large') return response.status(413).json({ error: 'Request is too large.' });
    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
      return response.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    console.error('Unhandled server error:', error);
    response.status(500).json({ error: 'Something went wrong. Please try again.' });
  });

  return { app, close: () => database.close() };
}
