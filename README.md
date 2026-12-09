# DASHORA

**Freshness meets speed.** DASHORA is a responsive quick-commerce demo for discovering neighbourhood groceries and placing a simulated 10-minute delivery order.

## Application overview

This V1 is a frontend-only MVP. It uses local product data and browser storage, with no account, backend, payment gateway, or real delivery integration. Orders are demonstrations only.

## Technology

- React and JavaScript
- Vite
- React Router
- Custom responsive CSS
- Lucide React icons
- Framer Motion
- Local storage for cart and the latest demo order

## Main features

- Responsive home page with a custom DASHORA identity and fresh-produce photography
- Eight interactive product categories and 24 local sample products
- Search by product name or category, including empty results and clear-search action
- Quantity-aware cart drawer, totals, delivery fee, and persistent cart
- Validated demo checkout and order confirmation with a generated ID
- Sample Bengaluru delivery-area selector

## Folder structure

```text
src/
  components/   Shared header, footer, product, category, promo, and cart UI
  context/      Persistent cart state
  data/         Local categories and products
  pages/        Home, checkout, and order confirmation routes
  utils/        Cart totals and INR formatting
  App.jsx
  main.jsx
  styles.css
```

## Run locally

Install Node.js LTS, then from this folder:

```bash
npm install
npm run dev
```

Create a production build or serve it locally:

```bash
npm run build
npm run preview
```

## Demo behavior and limitations

- The cart and latest demo order are saved in this browser’s local storage.
- Product and category photography loads from Unsplash and needs an internet connection; product cards show a local emoji illustration if an image cannot load.
- Checkout validates demo contact details, but no payment is collected and no delivery is created.
- The location selector, contact information, product prices, and inventory are illustrative.
- This MVP has no authentication, backend API, database, inventory sync, or live order tracking.

## Suggested future branches

- `feature/user-authentication` — registration, sign-in, and profiles
- `feature/backend-api` — product, inventory, and order APIs
- `feature/admin-dashboard` — catalogue and order management
- `feature/order-tracking` — order history and delivery status
- `feature/payment-integration` — payment processing and transaction state
- `feature/recommendation-system` — personalized product suggestions
- `feature/delivery-management` — delivery partner workflows
