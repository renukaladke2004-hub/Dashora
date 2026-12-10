# DASHORA

**Freshness meets speed.** DASHORA is a responsive quick-commerce demo for discovering neighbourhood groceries and placing a simulated 10-minute delivery order. The `userauth` branch adds backend-backed customer accounts.

## Application overview

This branch keeps the DASHORA storefront, and adds a local API for products, inventory, and persisted demo orders alongside the SQLite customer store. Accounts and admin access use server-side password verification and opaque, server-managed sessions. Orders remain demonstrations only: no payment or delivery is initiated.

## Technology

- React and JavaScript
- Vite
- React Router
- Express 5 API
- Node.js built-in SQLite and scrypt
- Custom responsive CSS
- Lucide React icons
- Framer Motion
- SQLite for customer accounts and sessions
- SQLite-backed product catalogue, inventory levels, demo orders, and administrator sessions
- HttpOnly, SameSite session cookies; rate-limited sign-in and registration
- Local storage for the shopping cart and the latest demo order confirmation
- Admin dashboard for product catalogue edits, inventory adjustments, order status updates, and operational summary

## Main features

- Responsive home page with a custom DASHORA identity and fresh-produce photography
- Eight interactive product categories and 24 local sample products
- Search by product name or category, including empty results and clear-search action
- Quantity-aware cart drawer, totals, delivery fee, and persistent cart
- Validated demo checkout and order confirmation with a generated ID
- Sample Bengaluru delivery-area selector
- Customer registration, sign-in, sign-out, and protected profile
- Editable profile name, mobile, and delivery address
- Password change with session revocation

## Folder structure

```text
src/
  components/   Shared header, footer, product, category, promo, and cart UI
  context/      Persistent cart and customer-authentication state
  components/   Authentication route protection
  data/         Local categories and products
  pages/        Home, account, auth, checkout, confirmation, and admin dashboard routes
  utils/        Cart totals and INR formatting
server/
  auth.js       Registration, sign-in, profile, and customer-session API
  admin.js      Admin login, product/inventory management, and order-management API
  storefront.js Public catalogue, inventory, and order-creation API
  database.js   SQLite schema, seed catalogue, and connection
  passwords.js  Password hashing and verification
tests/          Authentication API integration tests
vite.config.js  Vite setup and local API proxy
  App.jsx
  main.jsx
  styles.css
```

## Run locally

Use Node.js 22.13 or newer (the server uses the built-in `node:sqlite` module), set an administrator email and a strong 12–128 character password, then from this folder:

```bash
npm install
```

In PowerShell, configure the local admin credentials for the current terminal:

```powershell
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "use-a-unique-password-of-at-least-12-characters"
npm run dev
```

Alternatively, export `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the environment used to launch the server. Do not commit credentials or put them in the frontend.

`npm run dev` starts the API and Vite together. Open `/admin` to sign in to the dashboard. The SQLite database at `server/data/dashora.sqlite` is ignored by Git and initializes the sample catalogue with 50 units per product on first insert.

For isolated local runs, set `DATABASE_PATH` to an alternate SQLite file and `API_PROXY_TARGET` to the API origin before starting Vite. These settings are also useful when the default local ports are already in use.

## Storefront and admin API

- `GET /api/products`, `GET /api/products/:productId` — active catalogue; optional `category` and `q` query filters on the collection endpoint.
- `GET /api/inventory` — current active-product stock counts.
- `POST /api/orders` — validate and create a demo order using server-side prices; stock is checked and decremented transactionally.
- `GET /api/admin/me`, `POST /api/admin/login`, `POST /api/admin/logout` — admin session.
- `GET|POST /api/admin/products`, `PATCH|DELETE /api/admin/products/:productId` — catalogue management. Delete archives a product and preserves order history.
- `GET /api/admin/inventory`, `PATCH /api/admin/inventory/:productId` — inventory management.
- `GET /api/admin/orders`, `PATCH /api/admin/orders/:orderId` — order queue and valid status transitions (`pending` → `confirmed` → `preparing` → `out_for_delivery` → `delivered`). Cancelling an order restores its stock; reopening a cancelled order rechecks available stock.
- `GET /api/admin/summary` — dashboard product/order metrics.

State-changing requests use JSON, an `Origin` header, and the `X-Dashora-Request: 1` header. Admin endpoints require an HttpOnly, SameSite admin session cookie; admin credentials are server-only environment variables.

Run the API and auth integration tests:

```bash
npm test
```

Create and serve a production build:

```bash
npm run build
npm start
```

The production server serves the built app and API on port `3000`. Set `APP_ORIGIN` to the exact public origin when deploying behind a domain or reverse proxy. Set `TRUST_PROXY=true` only when the app is behind a trusted reverse proxy so secure cookies use the forwarded HTTPS protocol.

## Demo behavior and limitations

- The cart and latest demo order confirmation are saved in this browser’s local storage. Submitted demo orders and their item snapshots are also recorded in SQLite for admin order management.
- Customer account data and server-side sessions are saved in the local SQLite database. Passwords are hashed with Node.js scrypt and are not returned by the API.
- The app uses rate limits, JSON request checks, and same-site request headers for state-changing auth endpoints.
- Product and category photography loads from Unsplash and needs an internet connection; product cards show a local emoji illustration if an image cannot load.
- Checkout validates demo contact details, confirms live product prices and stock server-side, and records the demo order; no payment is collected and no delivery is created.
- The location selector, contact information, product prices, and inventory are illustrative.
- Account recovery/email verification, inventory sync with external providers, payment processing, and live order tracking are not included. Do not expose this development configuration directly to the public internet; production deployment still needs operational hardening, backups, HTTPS, and account recovery.

## Suggested future branches

- `feature/user-authentication` — registration, sign-in, and profiles
- `backend` — isolated product/inventory APIs and admin catalogue/order management
- `feature/order-tracking` — order history and delivery status
- `feature/payment-integration` — payment processing and transaction state
- `feature/recommendation-system` — personalized product suggestions
- `feature/delivery-management` — delivery partner workflows
