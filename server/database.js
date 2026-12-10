import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { products } from '../src/data/products.js';

export function openDatabase(databasePath = resolve('server/data/dashora.sqlite')) {
  mkdirSync(dirname(databasePath), { recursive: true });

  const database = new DatabaseSync(databasePath);
  database.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL COLLATE NOCASE UNIQUE,
      phone TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS sessions_expiration_idx ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS sessions_customer_idx ON sessions(customer_id);

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity TEXT NOT NULL,
      price INTEGER NOT NULL CHECK (price >= 0),
      original_price INTEGER CHECK (original_price IS NULL OR original_price >= price),
      image TEXT NOT NULL DEFAULT '',
      emoji TEXT NOT NULL DEFAULT '',
      badge TEXT,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS products_active_idx ON products(active, category);

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
      subtotal INTEGER NOT NULL,
      delivery INTEGER NOT NULL,
      total INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);
    CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status, created_at DESC);

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      name TEXT NOT NULL,
      quantity TEXT NOT NULL,
      price INTEGER NOT NULL,
      count INTEGER NOT NULL CHECK (count > 0),
      image TEXT NOT NULL DEFAULT '',
      emoji TEXT NOT NULL DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS admin_sessions_expiration_idx ON admin_sessions(expires_at);
  `);

  const insertProduct = database.prepare(`
    INSERT OR IGNORE INTO products
      (id, name, category, quantity, price, original_price, image, emoji, badge, stock, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 50, ?)
  `);
  const seededAt = new Date().toISOString();
  for (const product of products) {
    insertProduct.run(
      product.id,
      product.name,
      product.category,
      product.quantity,
      product.price,
      product.originalPrice ?? null,
      product.image,
      product.emoji,
      product.badge ?? null,
      seededAt,
    );
  }

  return database;
}
