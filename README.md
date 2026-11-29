# StockFlow — Inventory & Order Management System

A small-shop inventory and order management application built with the **MERN stack**. It gives admins and staff a clean workspace for products, stock and orders, and gives customers a simple storefront with a cart, **Razorpay test-mode checkout** and order tracking.

The project is intentionally written in plain JavaScript with small, readable functions so a junior developer can present and explain every part of it.

---

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@stockflow.com` | `Admin@123` |
| Staff | `staff@stockflow.com` | `Staff@123` |
| Customer | `priya@example.com` | `Customer@123` |
| Customer | `arjun@example.com` | `Customer@123` |
| Customer | `neha@example.com` | `Customer@123` |

Run the seed script once to create these accounts, 14 products and 10 sample orders. Seeded orders include realistic payment statuses (Paid, or Refunded for cancelled orders).

---

## Features

### Admin

- Dashboard with product, stock, order, pending, low-stock and out-of-stock cards
- Inventory overview bar chart and order status doughnut chart
- Recent orders and low-stock product list
- Create, view, edit and delete products
- Inventory management with quick `+ / -` adjustments and threshold editing
- View all orders, payment status and update order status
- Receive in-app alerts for low stock, open purchase orders and paid orders awaiting staff action
- Review return and exchange requests, inspect received items, restock sellable returns, issue online refunds or record offline refunds, and track exchange fulfilment
- Reports page with date filters, revenue trends, payment/order breakdowns, top products, category sales and CSV export
- Automated restock suggestions based on low-stock thresholds and paid sales history, with reorder quantities and estimated costs
- View all registered users and change roles
- Delete customer and staff accounts while preserving historical order and stock records; the current and last admin accounts are protected
- Admin-only user management page
- Update your own name, email and password from Settings

### Staff

- Staff dashboard (same live shop metrics)
- Create and edit products
- Update stock quantities and low-stock thresholds
- View all customer orders and update order status
- Open the same sales, payment and inventory reports as an admin
- Review return/exchange requests, receive and inspect items, record stock disposition, process refunds and complete exchanges
- Receive in-app alerts for low stock, open purchase orders and paid orders awaiting staff action
- Review automated restock suggestions and add the suggested units to stock
- Update your own name, email and password from Settings
- **Cannot** delete products, manage users or change roles

### Customer

- Register, log in and log out
- Sign in or register with Google using OAuth 2.0
- Browse and search the catalog
- Filter by category and sort by name, price, stock or newest
- View product details and stock status
- Save products to a persistent wishlist and remove them later
- Add to cart, change quantities and remove items
- Checkout with Razorpay test-mode payments (cards, UPI, netbanking, wallets)
- View order history and payment status
- View order details and follow status from Pending to Delivered
- Request a partial refund or replace returned units with the same product after delivery; track review, inspection and refund status
- Cancel an unpaid order to release reserved stock
- View a read-only profile with a shortcut to account settings

### All signed-in users

- Update name and email from Settings
- Change password by confirming the current password
- Switch between light, dark and system appearance; the choice is saved on the device

### Business rules

- Customers never send trusted prices or totals; the server calculates everything from the database.
- Stock is validated and **reserved** on the backend before the customer is sent to Razorpay.
- A Razorpay order is created server-side; the amount is always calculated in paise from database prices.
- Payment signatures are verified on the server. The frontend callback alone is never trusted.
- Orders store a snapshot of product name, SKU, unit price and quantity at purchase time.
- An order is confirmed only after a valid payment signature or a verified Razorpay webhook.
- Unpaid orders expire after 15 minutes and their reserved stock is released automatically.
- Cancelling an order returns its items to stock.
- Cancelling a paid order attempts a Razorpay refund before releasing stock. Seeded demo orders have no real payment ID, so they are marked refunded directly.
- Return requests are limited to delivered, paid order quantities. Staff approval and receipt inspection are required before restocking or issuing a refund. Exchanges replace each returned unit with the same product and reserve that SKU only when the return is received.
- Online return refunds are partial Razorpay refunds tied to an idempotent return reference. Offline or seeded orders can be completed by recording a manual refund reference.
- Unpaid orders cannot be moved to Processing, Shipped or Delivered.
- Cancelled orders cannot be reopened and delivered orders cannot be cancelled.
- SKUs and emails are unique.
- A wishlist belongs to one customer account and is only available to that customer.
- Product price must be greater than zero, stock cannot be negative.
- Stock status is calculated from quantity and the product's low-stock threshold:
  - **In Stock** — quantity above threshold
  - **Low Stock** — quantity above 0 but at or below threshold
  - **Out of Stock** — quantity is 0

---

## Tech stack

**Frontend**

- React 18 + Vite
- JavaScript (no TypeScript)
- Tailwind CSS
- React Router DOM
- Axios
- React Hook Form + Zod
- Lucide React icons
- Recharts
- Sonner toasts

**Backend**

- Node.js + Express
- MongoDB + Mongoose
- JWT authentication in an httpOnly cookie
- bcryptjs for password hashing (bcrypt algorithm)
- Helmet, CORS, rate limiting
- Razorpay Node SDK and Razorpay Checkout (test mode)

Razorpay test mode is the only external service required. No Redis, Docker or other extra services are needed.

---

## Project structure

```text
stockflow/
├── client/                       # React frontend
│   ├── public/                   # Favicon and product placeholder image
│   └── src/
│       ├── components/
│       │   ├── layout/           # AppLayout, Sidebar, Topbar, route guards
│       │   ├── orders/           # Order timeline
│       │   ├── products/         # Product card and shared product form
│       │   └── ui/               # Buttons, inputs, cards, badges, modal...
│       ├── context/              # AuthContext, CartContext and WishlistContext
│       ├── hooks/                # useAuth, useCart, useWishlist, useDebounce
│       ├── pages/
│       │   ├── admin/            # Dashboard, products, inventory, orders, reports, users
│       │   ├── auth/             # Login and Register
│       │   ├── customer/         # Dashboard, catalog, cart, checkout, orders, profile
│       │   ├── NotFound.jsx
│       │   ├── OrderDetails.jsx  # Shared by customers and staff/admin
│       │   ├── Settings.jsx      # Account settings for every role
│       │   └── Wishlist.jsx      # Customer saved products
│       ├── services/             # Axios instance + product/order/payment/report/wishlist API functions
│       ├── utils/                # Formatting, constants, stock helpers, Razorpay loader
│       ├── App.jsx               # All routes
│       └── main.jsx              # Providers and app entry point
├── server/                       # Express backend
│   ├── config/db.js              # MongoDB connection
│   ├── controllers/              # Order, payment and other request handlers
│   ├── middleware/               # protect, authorize, error handling
│   ├── models/                   # User, Product, Order (with payment fields)
│   ├── routes/                   # API route definitions
│   ├── seed/seed.js              # Demo data
│   ├── utils/                    # ApiError, asyncHandler, JWT cookie, Razorpay helpers
│   ├── app.js                    # Express app and middleware
│   └── server.js                 # Starts the server and unpaid-order cleanup
├── docs/CODE_GUIDE.md            # Detailed learning guide
├── PRESENTATION.md               # Presentation script and interview Q&A
├── README.md
└── package.json                  # Root scripts (install all, run both apps)
```

---

## Getting started

### Prerequisites

- Node.js 18 or newer (tested on Node 24)
- npm
- MongoDB 6+ running locally on `mongodb://127.0.0.1:27017`, or a MongoDB Atlas connection string

### 1. Install dependencies

From the project root:

```bash
npm run install:all
```

This installs the root, server and client dependencies.

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Then edit `server/.env` and set a strong `JWT_SECRET`. You can generate one with:

```bash
openssl rand -hex 32
```

`server/.env` example:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/stockflow
JWT_SECRET=your-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173

# Razorpay test mode (Dashboard → Account & Settings → API Keys)
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=your-test-key-secret

# Optional. Only needed if you configure a webhook in the Razorpay dashboard.
RAZORPAY_WEBHOOK_SECRET=your-webhook-secret
```

The Razorpay **key ID** is public and is returned to the checkout page. The **key secret** stays on the server and is never sent to the browser. Use test keys (`rzp_test_...`) while developing; no real money is charged.

For webhook testing, expose the local API with a tunnel such as ngrok and set the webhook URL to:

```text
https://your-tunnel.example/api/payments/webhook
```

Subscribe to `payment.captured`, `payment.failed`, `order.paid`, `refund.processed` and `refund.failed`. Copy the webhook secret into `RAZORPAY_WEBHOOK_SECRET` and restart the server. Pending return refunds can also be refreshed from the Razorpay API in the staff Returns page.

`client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

For Google Sign-In, create an OAuth 2.0 Client ID of type **Web application** in Google Cloud with `http://localhost:5173` as an authorized JavaScript origin. Put the same Client ID in `GOOGLE_CLIENT_ID` (`server/.env`) and `VITE_GOOGLE_CLIENT_ID` (`client/.env`). The browser sends Google's ID token to the server, which verifies it and issues the usual JWT cookie; no client secret is needed.

> `.env` files are ignored by Git. Only `.env.example` files are committed.

### 3. Start MongoDB

If MongoDB is installed as a service:

```bash
sudo systemctl start mongod
```

Or run it directly:

```bash
mongod --dbpath /path/to/your/data
```

For MongoDB Atlas, put the connection string in `MONGO_URI`.

### 4. Seed demo data

```bash
npm run seed
```

**Warning:** the seed script deletes existing users, products and orders in the configured database, then recreates the demo data. Do not run it against a database with data you want to keep.

### 5. Run the application

Both apps at once:

```bash
npm run dev
```

Or in two terminals:

```bash
npm run dev:server
npm run dev:client
```

Open:

- Frontend: <http://localhost:5173>
- API health check: <http://localhost:5000/api/health>

### Available scripts

| Command | What it does |
| --- | --- |
| `npm run install:all` | Install root, server and client dependencies |
| `npm run dev` | Run backend and frontend together |
| `npm run dev:server` | Run the Express API with Node watch mode |
| `npm run dev:client` | Run the Vite dev server |
| `npm run seed` | Reset and seed demo data |
| `npm run build` | Build the frontend for production |

---

## API overview

Successful responses always include `success: true` plus the relevant resource fields (for example `product`, `products`, `orders` or `user`). Errors have a consistent shape:

```json
{ "success": false, "message": "Clear explanation" }
```

Successful example:

```json
{
  "success": true,
  "message": "Product created successfully",
  "product": { "name": "Aurora Wireless Headphones", "sku": "ELEC-001" }
}
```

### Authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a customer account |
| POST | `/api/auth/login` | Public | Log in and set the JWT cookie |
| POST | `/api/auth/google` | Public | Verify a Google ID token, create/link the user and set the JWT cookie |
| POST | `/api/auth/logout` | Public | Clear the auth cookie |
| GET | `/api/auth/me` | Logged in | Return the current user |
| PATCH | `/api/auth/profile` | Logged in | Update name and email |
| PATCH | `/api/auth/password` | Logged in | Change password with the current password |

### Products

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/products` | Public | List/search/filter/sort/paginate products |
| GET | `/api/products/categories` | Public | Distinct categories |
| GET | `/api/products/:id` | Public | Single product |
| POST | `/api/products` | Staff, Admin | Create product |
| PUT | `/api/products/:id` | Staff, Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Delete product |

Product query parameters: `search`, `category`, `stock` (`in`, `low`, `out`), `sort` (`newest`, `name-asc`, `price-asc`, `price-desc`, `quantity-desc`, etc.), `page`, `limit`.

### Inventory

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/inventory` | Staff, Admin | Inventory summary + all products |
| PATCH | `/api/inventory/:productId` | Staff, Admin | Set quantity/threshold or apply an adjustment |

`PATCH` accepts `{ "quantity": 20 }`, `{ "adjustment": -1 }`, and/or `{ "lowStockThreshold": 5 }`.

### Orders and payments

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/orders` | Customer | Validate cart, reserve stock, create local order + Razorpay order |
| POST | `/api/orders/:id/payment/verify` | Customer owner | Verify Razorpay signature and confirm payment |
| POST | `/api/orders/:id/payment/cancel` | Customer owner | Cancel an unpaid order and release reserved stock |
| GET | `/api/orders/my-orders` | Customer | Own orders + personal stats |
| GET | `/api/orders` | Staff, Admin | All orders |
| GET | `/api/orders/:id` | Owner, Staff, Admin | Single order |
| PATCH | `/api/orders/:id/status` | Staff, Admin | Update order status; refunds a paid order on cancellation |
| GET | `/api/payments/config` | Public | Razorpay enabled/test-mode flags and public key ID |
| POST | `/api/payments/webhook` | Razorpay | Verify webhook signature and update payment status |

`POST /api/orders` returns the local order plus a `payment` object containing the public key ID, Razorpay order ID, amount in paise and currency. The browser opens Razorpay Checkout with those values, then sends the callback fields to `/payment/verify`.

### Returns and exchanges

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/returns/orders/:orderId` | Customer owner | Request a partial refund or same-product exchange for a delivered, paid order |
| GET | `/api/returns/order/:orderId` | Customer owner, Staff, Admin | View requests for an order |
| GET | `/api/returns` | Staff, Admin | Review the return queue |
| PATCH | `/api/returns/:id/review` | Staff, Admin | Approve or reject a request |
| PATCH | `/api/returns/:id/receive` | Staff, Admin | Inspect received condition and restock sellable items |
| POST | `/api/returns/:id/refund` | Staff, Admin | Issue an idempotent partial Razorpay refund |
| POST | `/api/returns/:id/manual-refund` | Staff, Admin | Record an offline refund reference |
| POST | `/api/returns/:id/refresh-refund` | Staff, Admin | Refresh a pending Razorpay refund |
| PATCH | `/api/returns/:id/complete-exchange` | Staff, Admin | Mark a reserved replacement shipment fulfilled |

### Notifications

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/notifications` | Staff, Admin | Refresh and list active operational alerts with unread count |
| PATCH | `/api/notifications/:id/read` | Staff, Admin | Mark one alert as read |
| PATCH | `/api/notifications/read-all` | Staff, Admin | Mark all active alerts as read |

Alerts cover low/out-of-stock products, purchase orders awaiting receipt, and paid orders awaiting processing, shipment or delivery confirmation. Resolved alerts leave the active list; a condition that becomes active again is marked unread.

Razorpay return refunds use its `X-Refund-Idempotency` header so retrying an uncertain request with the same return ID does not create a duplicate refund.

The webhook needs the **raw** request body for signature verification. `server/app.js` keeps `req.rawBody` while parsing JSON, so the signature check is not affected by normal body parsing.

### Users

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/users` | Admin | List/search users |
| PATCH | `/api/users/:id/role` | Admin | Change a user's role |
| DELETE | `/api/users/:id` | Admin | Delete a user account; cannot delete yourself or the last admin |

### Wishlist

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/wishlist` | Customer | Saved products with current price and stock |
| POST | `/api/wishlist/:productId` | Customer | Add a product; adding twice is safe |
| DELETE | `/api/wishlist/:productId` | Customer | Remove a product |

Wishlist product IDs are stored on the customer's user document. The API populates them with current product data, so price and stock changes are reflected immediately. Deleted products are filtered out instead of showing empty cards.

### Dashboard

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/dashboard` | Staff, Admin | Stats, charts, recent orders, low stock |

### Reports

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/reports` | Staff, Admin | Sales, payment, product, category and inventory report |

Report query parameters: `range` (`7d`, `30d`, `90d`, `month`, `all`) or a custom `startDate` and `endDate` in `YYYY-MM-DD` format. Revenue counts paid orders only; refunded and cancelled orders are excluded from revenue and reported separately. The frontend exports the current report as a CSV file.

### Restock suggestions

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/restock?days=30` | Staff, Admin | Reorder suggestions from thresholds and paid sales history |

`days` is a whole number from 1 to 365 (default `30`). Only paid, non-cancelled orders in that window count as sales. A product is suggested when its quantity is at or below its low-stock threshold, or when sales are likely to exhaust it within the assumed 7-day lead time. The suggested quantity raises stock to cover 30 days of average sales, or twice the threshold, whichever is higher. The response includes units sold, daily sales rate, days of cover, urgency, suggested units, estimated cost and a human-readable reason. Staff and admins can apply a suggestion from the UI, which adds the units through the existing inventory update endpoint.

---

## How the main flows work

A detailed explanation is in [`docs/CODE_GUIDE.md`](docs/CODE_GUIDE.md).

### Authentication

1. Register hashes the password with bcrypt in a Mongoose `pre("save")` hook.
2. Login compares the submitted password with the hash.
3. The server signs a JWT containing the user ID and puts it in an **httpOnly** cookie. Browser JavaScript cannot read it.
4. `protect` middleware verifies the cookie and loads the user on every protected request.
5. The frontend calls `/api/auth/me` on startup to restore the session.
6. Logout clears the cookie.

### Role-based authorization

- `authorize("admin", "staff")` runs after `protect` and checks `req.user.role`.
- Every protected API route declares its allowed roles on the server.
- Frontend route guards and hidden buttons are only for user experience. They are **not** the security boundary.
- Customers can only read their own orders, enforced inside `getOrderById`.
- Admins cannot change their own role, and the last admin cannot be demoted.

### Product CRUD

- The product form uses React Hook Form + Zod for immediate feedback.
- The API validates again with Mongoose (required fields, min values, unique SKU).
- Search uses a case-insensitive regex on name and SKU.
- Stock status is a Mongoose virtual, so it is always computed from current quantity and threshold.

### Checkout and payment flow

1. The browser sends only `{ product, quantity }` items.
2. The server validates product IDs and quantities, and merges duplicate products.
3. It loads the products, checks availability and builds order items using **database prices**. Any prices or totals sent by the browser are ignored.
4. For each item, it runs an atomic conditional update:
   `{ quantity: { $gte: requested } } → { $inc: { quantity: -requested } }`
   This prevents two customers from overselling the same stock.
5. It creates a local order with `paymentStatus: "Pending"` and a 15-minute payment window.
6. It creates a Razorpay order with `amount = Math.round(totalAmount * 100)` (paise), then returns the public key ID and Razorpay order ID.
7. The frontend opens Razorpay Checkout. The customer pays with a test card, UPI, netbanking or wallet.
8. Razorpay calls the frontend handler with `razorpay_order_id`, `razorpay_payment_id` and `razorpay_signature`.
9. The frontend sends those values to `POST /api/orders/:id/payment/verify`. The server recomputes the HMAC-SHA256 signature with `RAZORPAY_KEY_SECRET`.
10. A valid signature marks the order **Paid** and moves it from Pending to Confirmed. An invalid signature is rejected and the payment is marked Failed.
11. The cart is cleared only after the server confirms the payment. The customer is sent to the order details page.

### Payment webhook

Razorpay can also call `POST /api/payments/webhook`. The endpoint:

- Requires `RAZORPAY_WEBHOOK_SECRET`.
- Verifies the `x-razorpay-signature` against the raw request body.
- Handles `payment.captured` and `order.paid` by marking the order paid (idempotent).
- Handles `payment.failed` by recording the failure.
- If a payment arrives after the local order was cancelled or expired, it records the payment and attempts an automatic refund.
- Handles `refund.processed` and `refund.failed` updates for return refunds.

The webhook is optional for local development but recommended for production because it confirms payments even if the customer closes the browser after paying.

### Cancellation, refunds and abandoned payments

- Closing the Razorpay modal calls the cancel endpoint, which marks the order Cancelled and releases stock.
- The customer can also cancel an unpaid order from the order details page.
- Staff/admin can cancel an unpaid order. It cannot be moved to Processing, Shipped or Delivered while unpaid.
- Cancelling a paid order calls the Razorpay refund API before restoring stock. If the refund fails, the cancellation is rejected so the order is not silently left unrefunded.
- Seeded demo orders have no real Razorpay payment ID, so cancelling one marks it Refunded directly.
- Every 5 minutes the server finds unpaid orders older than 15 minutes, cancels them and restores their stock. This prevents abandoned checkouts from holding inventory forever.

### Stock safety limitation

The local MongoDB setup is a **standalone server**, which does not support multi-document transactions. The project therefore uses the conditional atomic update plus rollback approach described above.

Limitations to be aware of:

- A server crash between two item updates could leave stock partly reduced.
- If restoring stock after a failed order also fails (for example, the database goes down), the data can be inconsistent.
- Cancellation restores stock and then saves the status. A crash between those steps is possible.
- Expiry cleanup cancels the order first, then restores stock. A crash between those steps is possible.

For production, run MongoDB as a replica set and wrap the stock reduction and order creation in a transaction. The business rules would stay the same; only the database calls would change. This trade-off is intentional and documented for the assignment.

### Data model relationships

- `User` 1 → many `Order`s (`Order.customer`)
- `Order` embeds `items`; each item references a `Product` but also stores `productName`, `sku`, `unitPrice` and `quantity`
- `Order` stores payment fields: `paymentStatus`, `razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature`, `paidAt`, `paymentExpiresAt`, `razorpayRefundId`, `refundedAt` and `paymentFailureReason`
- `Product` does not store orders

The copied item fields are deliberate: an old order must still show the correct name and price even if the product is edited or deleted later. Payment IDs are also stored so staff can reconcile an order with the Razorpay dashboard.

---

## Security checklist

- Passwords hashed with bcrypt; never returned by the API
- JWT in an httpOnly, SameSite=Lax cookie; `Secure` in production
- CORS restricted to `CLIENT_URL` with credentials enabled
- Helmet security headers
- Rate limiting on the login and registration endpoints
- Input validation on both frontend and backend
- Role checks on every protected API route
- Order ownership checks
- Razorpay key secret and webhook secret stay on the server; only the public key ID reaches the browser
- Payment amount is calculated from database prices in paise, never trusted from the browser
- Razorpay payment signatures and webhook signatures are verified with HMAC-SHA256
- Webhook signature uses the raw request body
- Unique email and SKU indexes
- Request body size limit
- No `.env` files committed

**CSRF note:** the cookie is SameSite=Lax and the API only accepts JSON from the allowed frontend origin. For a high-security production app, add a CSRF token as well.

---

## Testing performed

### Backend integration checks — 64 passed

Tested with curl against a running server and seeded database after the payment integration:

- Register, duplicate email, login, wrong password, `/me`, logout, cookie clearing
- Unauthenticated and unauthorized access (401/403)
- Public product list, search by SKU, category filter, sorting, categories
- Staff create/edit, duplicate SKU, invalid price, negative stock
- Staff delete forbidden; admin delete allowed
- Inventory view and updates, over-decrease rejection, negative quantity rejection
- Customer order creation with server-side price calculation and stock reservation
- Razorpay order creation, amount in paise and test-mode config
- Valid signature verification, invalid signature rejection, paid order confirmation
- Unpaid order cancellation and stock restoration
- Order ownership, staff order listing, customer order listing forbidden
- Unpaid orders cannot be processed; paid orders can be updated
- Cancellation of a paid demo order marks it Refunded; cancelled orders cannot be reopened
- Webhook rejects requests when no webhook secret is configured
- Admin user listing, staff forbidden, role updates, invalid role, self-role change blocked
- Dashboard access for admin/staff, forbidden for customer

### Payment browser checks — 19 passed

Tested with headless Chrome, a stubbed Razorpay modal and a real server-side signature:

- Checkout shows Razorpay and the test-mode badge
- A payment order is created and the Razorpay order ID is present
- The amount is sent in paise with `INR`
- Successful payment verification navigates to order details, shows **Paid** and **Confirmed**, and clears the cart (9 checks)
- Dismissing Razorpay cancels the order, releases stock, and shows **Cancelled**/**Failed**
- Admin orders table has a Payment column and shows paid orders (6 checks)
- Customer can cancel an unpaid order from order details (4 checks)

### Reports checks — 12 API and 13 browser checks passed

Tested with curl and headless Chrome against the seeded database:

- `7d`, `30d`, `90d`, `month`, `all` and custom date ranges return the expected order counts
- Invalid dates, reversed ranges and unknown ranges return a clear `400`
- Staff can read reports; customers receive `403`; anonymous requests receive `401`
- The Reports sidebar link, summary cards, charts, top products, category sales and inventory snapshot render
- Switching to a custom range with no orders shows the empty states
- Export CSV downloads the current report with summary, products and order rows
- No browser console errors or runtime exceptions were observed

### Wishlist and settings checks — 21 API and 18 browser checks passed

Tested with curl and headless Chrome against the seeded database:

- Customers can add, duplicate-add, list and remove wishlist products; duplicates do not create extra entries
- Invalid product IDs return `400`; unknown products return `404`; anonymous requests return `401`; staff receive `403`
- Wishlist products include current price and computed stock status
- The Wishlist page shows saved products and filled hearts; removing an item updates the list and shows a toast
- The catalog heart button adds a product and updates the saved state; the wishlist count restores after navigation
- Customers can update name/email, and the sidebar refreshes with the new name
- Duplicate emails return `409` and invalid emails return `400`
- Wrong, short and unchanged passwords are rejected; a valid change works and the old password stops working
- Settings is available to every role; `/wishlist` redirects staff/admin to their dashboard
- No browser runtime exceptions or console errors were observed (the expected wrong-password `401` is logged by the browser)

The original 24 core UI checks (admin dashboard/charts, product CRUD, inventory, order status, users, customer catalog/cart, profile, mobile layout, role guards, registration and cart isolation) were run before payment integration. The checkout, order list, order details, reports, wishlist and settings screens were retested above. The production build succeeds.

Only expected `401` responses from `/api/auth/me` appear in the browser console when logged out. No page/runtime errors were observed.

### Manual smoke test

1. `npm run seed`
2. `npm run dev`
3. Log in as the admin and check the dashboard.
4. Create a product, edit it, adjust its stock, then delete it.
5. Log in as a customer in another browser profile, add a product to the cart and continue to checkout.
6. Pay with a Razorpay test card/UPI. Confirm the order becomes **Paid** and **Confirmed**, and stock decreased in the admin inventory.
7. Close the Razorpay modal on another checkout and confirm the order becomes **Cancelled** and stock is restored.
8. Open the order as staff and change its status. Cancel a paid demo order and confirm it becomes **Refunded**.
9. Save a product from the catalog, open Wishlist, remove it, and confirm the heart state updates.
10. Open Settings, update your name, then change your password and log in with the new one.
11. Try opening `/admin` as a customer and `/wishlist` as staff — both should redirect.

---

## Known limitations

- Razorpay is integrated in **test mode**. Live keys, KYC and production settlement are not configured.
- The webhook is optional locally. Without `RAZORPAY_WEBHOOK_SECRET`, the webhook endpoint returns 503; frontend signature verification still works.
- Local webhook testing needs a public HTTPS tunnel such as ngrok.
- Abandoned payments expire after 15 minutes. A customer cannot retry the same unpaid order from the UI; they place a new order after stock is released.
- A real refund requires a real Razorpay payment ID. If the refund API fails, the cancellation is rejected and staff must retry or refund from the Razorpay dashboard.
- No shipping address, delivery tracking or invoices.
- Wishlist is customer-only and does not send price-drop or back-in-stock alerts.
- There is no email verification or password-reset-by-email flow; roles are managed by an admin.
- Product images are URLs only; there is no file upload.
- Standalone MongoDB cannot use transactions; see the stock-safety limitation above.
- Order management filters by status only (no customer/date/payment filter).
- Inventory page loads all products (fine for a small shop); it does not paginate.
- Role changes apply to API access immediately, but the sidebar may need a refresh to reflect a new role.
- A product can be deleted while old orders reference it; order history still works because item details are snapshotted.
- The JWT lasts 7 days and there is no refresh-token or server-side revocation list.
- The production frontend is a single ~965 KB JavaScript chunk because Recharts is included; code splitting would reduce the initial download.

---

## Troubleshooting

**`MongoDB connection failed`**
Start MongoDB and confirm `MONGO_URI` points to it. The default is `mongodb://127.0.0.1:27017/stockflow`.

**Login succeeds but the next request returns 401**
- Check that the frontend uses `withCredentials: true` (it does in `client/src/services/api.js`).
- Confirm `CLIENT_URL` exactly matches the frontend origin.
- Make sure you open the app through `http://localhost:5173`, not a different host.

**CORS error**
Update `CLIENT_URL` in `server/.env` and restart the backend.

**Razorpay checkout does not open**
- Confirm `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set in `server/.env` and restart the backend.
- Check `GET /api/payments/config`: `enabled` should be `true` and `testMode` should be `true` for test keys.
- The checkout script is loaded from `https://checkout.razorpay.com`; check the browser network tab and any content blocker.

**`Payment verification failed`**
The Razorpay signature did not match. Do not retry blindly. Check that the backend and Razorpay dashboard use the same key pair, and check the order's payment status in the Razorpay dashboard.

**Webhook returns 503**
`RAZORPAY_WEBHOOK_SECRET` is not set. Add the secret from the Razorpay dashboard to `server/.env` and restart. For local testing, expose the API with a tunnel and use the tunnel URL as the webhook endpoint.

**Refund failed (502)**
The Razorpay refund API rejected the request. The order remains confirmed and stock is not released, so nothing is silently lost. Retry after checking the payment in the Razorpay dashboard, or refund it manually there.

**Port already in use**
Change `PORT` in `server/.env` and `VITE_API_URL` in `client/.env`, or stop the process using the port.

**Images do not load**
Seed images use Unsplash URLs and need internet access. The UI automatically falls back to a local placeholder.

**429 Too Many Requests**
Login and registration are rate-limited to 100 requests per 15 minutes per IP. Normal browsing and `/auth/me` checks are not affected. Wait and try again.

**Seed wipes my data**
That is expected. The seed script clears users, products and orders before inserting demo data.

---

## Important files to study

Read in this order:

**Backend**

1. `server/server.js` — starts the app, connects to MongoDB and schedules unpaid-order cleanup
2. `server/app.js` — Express middleware (including raw-body capture) and route mounting
3. `server/models/User.js`, `Product.js`, `Order.js`
4. `server/middleware/auth.js` — `protect` and `authorize`
5. `server/controllers/authController.js`
6. `server/controllers/productController.js`
7. `server/controllers/inventoryController.js`
8. `server/controllers/orderController.js` — stock, orders, payment verification, cancellation and expiry
9. `server/controllers/paymentController.js` — Razorpay config and webhook
10. `server/utils/razorpay.js` — Razorpay client, signature checks and refunds
11. `server/middleware/error.js`
12. `server/seed/seed.js`

**Frontend**

1. `client/src/main.jsx` — providers and entry point
2. `client/src/App.jsx` — all routes and role guards
3. `client/src/context/AuthContext.jsx` and `CartContext.jsx`
4. `client/src/services/api.js` — Axios setup
5. `client/src/services/orderService.js` and `paymentService.js`
6. `client/src/components/layout/ProtectedRoute.jsx` and `RoleRoute.jsx`
7. `client/src/components/layout/AppLayout.jsx` / `Sidebar.jsx`
8. `client/src/pages/auth/Login.jsx`
9. `client/src/pages/customer/Catalog.jsx` and `Cart.jsx`
10. `client/src/pages/customer/Checkout.jsx` — Razorpay Checkout flow
11. `client/src/utils/razorpay.js` — loads the Razorpay script once
12. `client/src/components/ui/PaymentStatusBadge.jsx`
13. `client/src/pages/admin/AdminDashboard.jsx`
14. `client/src/pages/admin/Inventory.jsx`
15. `client/src/pages/OrderDetails.jsx`

For a guided explanation, read [`docs/CODE_GUIDE.md`](docs/CODE_GUIDE.md) and [`PRESENTATION.md`](PRESENTATION.md).
