# DASHORA

**Freshness meets speed.** DASHORA is a responsive quick-commerce demo for discovering neighbourhood groceries and placing a simulated 10-minute delivery order. The `userauth` branch adds backend-backed customer accounts.

## Application overview

This branch keeps the local-product storefront and demonstration checkout, and adds a local API and SQLite customer store. Accounts use server-side password hashes and opaque, server-managed sessions. Orders remain demonstrations only.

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
- HttpOnly, SameSite session cookies; rate-limited sign-in and registration
- Local storage for the shopping cart and latest demo order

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
  context/      Persistent cart state
  components/   Authentication route protection
  data/         Local categories and products
  pages/        Home, account, auth, checkout, and confirmation routes
  utils/        Cart totals and INR formatting
server/
  auth.js       Registration, sign-in, profile, and session API
  database.js   SQLite schema and connection
  passwords.js  Password hashing and verification
tests/          Authentication API integration tests
vite.config.js  Vite setup and local API proxy
  App.jsx
  main.jsx
  styles.css
```

## Run locally

Use Node.js 22.13 or newer (the server uses the built-in `node:sqlite` module), then from this folder:

```bash
npm install
npm run dev
```

`npm run dev` starts the API and Vite together. The first registered customer is stored in `server/data/dashora.sqlite`, which is ignored by Git.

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

- The cart and latest demo order are saved in this browser’s local storage.
- Customer account data and server-side sessions are saved in the local SQLite database. Passwords are hashed with Node.js scrypt and are not returned by the API.
- The app uses rate limits, JSON request checks, and same-site request headers for state-changing auth endpoints.
- Product and category photography loads from Unsplash and needs an internet connection; product cards show a local emoji illustration if an image cannot load.
- Checkout validates demo contact details, but no payment is collected and no delivery is created.
- The location selector, contact information, product prices, and inventory are illustrative.
- Account recovery/email verification, inventory sync, payment processing, and live order tracking are not included. Do not expose this development configuration directly to the public internet; production deployment still needs operational hardening, backups, HTTPS, and account recovery.

## Suggested future branches

- `feature/user-authentication` — registration, sign-in, and profiles
- `feature/backend-api` — product, inventory, and order APIs
- `feature/admin-dashboard` — catalogue and order management
- `feature/order-tracking` — order history and delivery status
- `feature/payment-integration` — payment processing and transaction state
- `feature/recommendation-system` — personalized product suggestions
- `feature/delivery-management` — delivery partner workflows
