# StockFlow — Presentation Guide

Everything you need to introduce, demo and defend the project.

---

## 1. Project introduction

**StockFlow** is a full-stack inventory and order management system for a small shop. It replaces spreadsheets and disconnected chat messages with one shared workspace.

It has three roles:

- **Admin** — runs the shop and manages users.
- **Staff** — handles products, stock and orders.
- **Customer** — browses products, pays through Razorpay test mode, places orders and tracks them.

The application is built with the MERN stack and written in plain JavaScript so the logic is easy to follow.

---

## 2. Problem statement

A small shop usually tracks stock in a notebook or spreadsheet. Common problems:

- Staff do not know the real stock level while talking to a customer.
- Two people sell the last item at the same time.
- Prices in old orders change when a product is edited.
- Customers keep asking for order status.
- Everyone can see or change everything, with no access control.

StockFlow solves these with a single database, server-side stock checks, snapshotted order items and role-based access.

---

## 3. Objectives

1. Give admins and staff a clear dashboard for products, stock and orders.
2. Let customers shop, pay through a test payment gateway and track their own orders.
3. Enforce permissions on the **server**, not just by hiding buttons.
4. Never trust prices, stock or payment results from the browser.
5. Keep the code simple enough for a junior developer to explain.
6. Provide a responsive UI that works on desktop, tablet and mobile.

---

## 4. Tech stack

| Layer | Technology | Why |
| --- | --- | --- |
| UI | React 18 + Vite | Fast development, component-based UI |
| Styling | Tailwind CSS | Consistent design without large CSS files |
| Routing | React Router DOM | Protected and nested routes |
| Forms | React Hook Form + Zod | Simple form state and validation |
| HTTP | Axios | Central API instance with credentials |
| Charts | Recharts | Inventory and order status charts |
| Toasts | Sonner | Lightweight feedback |
| Icons | Lucide React | Clean, consistent icons |
| API | Node.js + Express | Small, readable REST API |
| Database | MongoDB + Mongoose | Flexible documents with schema validation |
| Payments | Razorpay (test mode) | Test checkout, signature verification and refunds |
| Auth | JWT + httpOnly cookie | Stateless auth with safer token storage |
| Passwords | bcryptjs | Salted password hashing |

Docker, Redis and microservices are not needed. Razorpay test mode is the only external service used.

---

## 5. Architecture overview

```text
┌─────────────────────────────┐
│  React SPA (Vite, port 5173) │
│  Pages → Contexts → Services│
└──────────────┬──────────────┘
               │ Axios + httpOnly cookie
               ▼
┌─────────────────────────────┐
│ Express API (port 5000)     │
│ Routes → Middleware →       │
│ Controllers → Models        │
└──────────────┬──────────────┘
               │ Mongoose
               ▼
┌─────────────────────────────┐
│ MongoDB                     │
│ users, products, orders     │
└─────────────────────────────┘
```

Request lifecycle:

1. A page calls a service function.
2. Axios sends the request with the auth cookie.
3. Express runs global middleware.
4. The route runs `protect` and `authorize`.
5. The controller validates and performs the business logic.
6. Mongoose reads/writes MongoDB.
7. A consistent JSON response returns.
8. React updates state and re-renders.

Payment lifecycle:

```text
React checkout
   → POST /api/orders
   → server reserves stock + creates Razorpay order
   → Razorpay Checkout opens
   → customer pays with a test card/UPI
   → server verifies the HMAC signature
   → order becomes Paid + Confirmed
   → optional webhook confirms the same payment
```

---

## 6. Database models

### User

```text
name, email (unique), password (hashed), role, createdAt, updatedAt
```

### Product

```text
name, sku (unique), description, category, price,
quantity, lowStockThreshold, imageUrl, timestamps
```

Stock status is a **virtual**: In Stock / Low Stock / Out of Stock. It is calculated from quantity and threshold, so it is never out of date.

### Order

```text
customer → User
items: [
  product → Product,
  productName, sku, quantity, unitPrice   ← snapshot
]
totalAmount, status, timestamps

paymentStatus: Pending | Paid | Failed | Refunded | Not Required
razorpayOrderId, razorpayPaymentId, razorpaySignature
paidAt, paymentExpiresAt, razorpayRefundId, refundedAt
paymentFailureReason
```

### Relationships

```text
User 1 ─── many Orders
Order 1 ── many embedded items
Item many ─ 1 Product (reference)
```

**Why snapshot the item details?** An order is a historical record. If a product's price or name changes later, the old order must still show what the customer actually bought and paid.

---

## 7. Main features

**Admin**

- Dashboard cards, inventory bar chart, order status doughnut
- Recent orders, low-stock alerts, quick actions
- Full product CRUD
- Inventory management
- All orders, payment status and status updates
- Reports with date filters, revenue trend, top products, category sales, payment/order breakdowns, inventory snapshot and CSV export
- User list and role management
- Account settings for name, email and password

**Staff**

- Staff dashboard
- Create/edit products
- Adjust stock and thresholds
- View all orders, payment status and update status
- View sales, payment and inventory reports
- Account settings for name, email and password
- No delete, no user management

**Customer**

- Register, login, logout
- Catalog with search, category filter, sort and pagination
- Product details and stock availability
- Persistent wishlist with heart buttons and a saved-products page
- Cart with quantity controls
- Razorpay test-mode checkout
- Payment success, cancellation and retry handling
- My Orders, order details, payment status, status timeline, profile
- Account settings for name, email and password

---

## 8. Authentication flow

```text
Register:
name/email/password
   → validate
   → check duplicate email
   → bcrypt hash in pre-save hook
   → save user (role = customer)
   → sign JWT { id }
   → set httpOnly cookie
   → return public user

Login:
email/password
   → find user, select +password
   → bcrypt.compare
   → sign JWT
   → set httpOnly cookie

Every protected request:
cookie → jwt.verify → load user → req.user → next()

Logout:
clear cookie
```

Key points:

- The password is hashed, never stored in plain text.
- The JWT is in an httpOnly cookie, so frontend JavaScript cannot read it.
- `sameSite: "lax"` and `secure` in production.
- The frontend calls `/api/auth/me` on startup to restore the session.
- If the session expires, a 401 event clears the auth context.

---

## 9. Product management flow

```text
Admin/Staff opens product form
   → React Hook Form + Zod validate
   → POST /api/products or PUT /api/products/:id
   → protect + authorize("admin", "staff")
   → controller picks only allowed fields
   → Mongoose validates (price > 0, quantity ≥ 0, unique SKU)
   → product saved
   → toast + redirect to product list
```

Search/filter:

- `search` → case-insensitive regex on name or SKU
- `category` → exact match
- `stock` → `$expr` comparing quantity with threshold
- `sort` → whitelisted sort options
- `page`/`limit` → server-side pagination

Delete is admin-only. Past orders still display correctly because they keep a snapshot.

---

## 10. Checkout and payment flow

```text
Customer cart
   → POST /api/orders { items: [{ product, quantity }] }
   → protect + authorize("customer")
   → validate IDs and quantities
   → merge duplicate products
   → load products from MongoDB
   → check stock
   → build items using DATABASE prices
   → calculate total on the server
   → atomic conditional stock decrement per item
   → if any item fails: restore previously reduced stock
   → create local order (Pending / paymentStatus Pending, 15-minute window)
   → create Razorpay order (amount in paise)
   → return local order + Razorpay order + public key ID
   → frontend opens Razorpay Checkout
   → customer pays
   → POST /api/orders/:id/payment/verify
   → server verifies HMAC-SHA256 signature
   → valid: paymentStatus Paid, status Confirmed
   → invalid: paymentStatus Failed, 400 response
```

The browser never sends a trusted price or total. Even if someone edits the request to `unitPrice: 1`, the order still uses the database price. The Razorpay amount is calculated on the server from that same total.

**If the customer closes the payment window:** the frontend calls `/payment/cancel`, which marks the order Cancelled and restores stock. If the browser disappears entirely, the server expires unpaid orders after 15 minutes and releases the stock.

**If the customer pays but the browser closes:** a configured Razorpay webhook marks the order paid. The webhook verifies its signature against the raw request body.

**If a paid order is cancelled:** the server calls the Razorpay refund API before restoring stock. If the refund fails, the cancellation is rejected so money and stock are not silently lost.

---

## 11. Stock validation logic

The important query:

```js
Product.findOneAndUpdate(
  { _id: productId, quantity: { $gte: requestedQuantity } },
  { $inc: { quantity: -requestedQuantity } },
  { new: true }
);
```

- Condition and decrement happen in one operation.
- If two customers order the last unit, only one update succeeds.
- The other request receives `null` and gets a clear "not enough stock" error.
- Stock cannot go negative through this path.

**Transaction limitation:** the local MongoDB is standalone, so multi-document transactions are unavailable. The project uses conditional updates plus rollback. A crash between two updates could leave partial stock changes. For production, use a replica set and `session.withTransaction(...)`.

**Payment reservation:** stock is reserved before Razorpay opens. This guarantees the customer is not charged for an item that sold out in another tab. The trade-off is that abandoned checkouts hold stock briefly; the 15-minute expiry cleanup releases it.

**Cancellation:** cancelling an unpaid order releases stock immediately. Cancelling a paid order refunds through Razorpay first, then restores stock. Cancelled orders cannot be reopened; delivered orders cannot be cancelled.

---

## 12. Role-based permissions

| Capability | Customer | Staff | Admin |
| --- | :---: | :---: | :---: |
| Browse catalog / cart / order | Yes | — | — |
| View own orders | Yes | — | — |
| View all orders | — | Yes | Yes |
| Create/edit products | — | Yes | Yes |
| Delete products | — | — | Yes |
| Inventory updates | — | Yes | Yes |
| Update order status | — | Yes | Yes |
| User management / roles | — | — | Yes |
| Dashboard | — | Yes | Yes |
| Reports / CSV export | — | Yes | Yes |
| Wishlist | Yes | — | — |
| Account settings | Yes | Yes | Yes |

Backend enforcement:

- `protect` → logged in?
- `authorize(...roles)` → correct role?
- Ownership check → is this the customer's own order?

Frontend:

- `ProtectedRoute` → login required
- `RoleRoute` → role required
- Sidebar hides links the role cannot use

Hiding a button is not security. The API is always the final check.

---

## 13. Challenges and solutions

| Challenge | Solution |
| --- | --- |
| Overselling stock | Atomic conditional update `quantity >= requested` |
| Standalone MongoDB has no transactions | Rollback helper + documented production upgrade path |
| Users tampering with prices | Recalculate everything from database prices |
| Fake payment success callback | Verify Razorpay HMAC signature on the server |
| Abandoned checkout holds stock | 15-minute payment window + background expiry cleanup |
| Paid order cancelled | Razorpay refund before stock restoration |
| Old orders changing after product edits | Snapshot name, SKU and unit price in order items |
| Duplicate emails/SKUs | Unique indexes + clear 409 error messages |
| Role security | Backend middleware + ownership checks |
| Session management | httpOnly JWT cookie + `/auth/me` on startup |
| Responsive tables | Separate desktop table and mobile card layouts |
| Cart leaking between accounts | Cart stored per user ID in localStorage |
| Low-stock visibility | Virtual stock status + dashboard alerts + threshold per product |

---

## 14. Future improvements

1. MongoDB replica set + real transactions for order creation and cancellation.
2. Production Razorpay live keys, webhook monitoring and payment reconciliation.
3. Automated tests (Jest/Supertest for API, Playwright for UI).
4. Product image uploads (Cloudinary or local storage).
5. Refresh tokens and server-side token revocation.
6. CSRF token for additional protection.
7. Shipping address, order notes and printable invoices.
8. Email notifications on status changes.
9. CSV import/export for products and stock.
10. Audit log for inventory changes.
11. Barcode/SKU scanning.
12. Customer profile editing and password change.
13. Order search by customer, date range and order number.

Do **not** list all thirteen in a 5-minute presentation. Pick two or three that you can explain.

---

## 15. Five-minute presentation script

### 0:00–0:30 — Introduction

> Hi, I'm [name]. I built StockFlow, an inventory and order management system for a small shop. It is a MERN application with three roles: admin, staff and customer. The goal was to replace spreadsheets with one shared, secure workspace.

### 0:30–1:00 — Problem and objectives

> Small shops often don't know their real stock, and two staff members can sell the same last item. Old order prices can also change when a product is edited. I wanted one system that keeps stock accurate, protects customer orders, and gives each role the right level of access.

### 1:00–1:30 — Tech stack and architecture

> The frontend is React with Vite, Tailwind and React Router. The backend is Express and MongoDB with Mongoose. The API is a REST API. Authentication uses a JWT stored in an httpOnly cookie. The frontend calls the API through a service layer, and the backend enforces all permissions. Payments use Razorpay test mode: the server creates the Razorpay order, and the server verifies the payment signature before confirming the order.

### 1:30–2:15 — Demo: admin

> Here is the admin dashboard. It shows total products, stock units, orders, pending orders, low stock and out-of-stock counts. The bar chart shows stock by category, and the doughnut shows order status. Below are recent orders and low-stock alerts.
>
> On the products page I can search, filter and sort. I can create a product; the server validates the price, stock and unique SKU. I can edit it, adjust stock on the inventory page, and delete it as an admin.
>
> The reports page lets me choose a date range and see paid revenue, average order value, top products, category sales, payment status and order status. I can also download the current report as a CSV. Revenue only counts paid orders, and refunded orders are shown separately.

### 2:15–2:45 — Demo: customer

> Now I'll log in as a customer. The catalog supports search, category filters and sorting. I'll open a product, add it to the cart, change the quantity, and check out.
>
> I can also tap the heart on a product to save it to my wishlist. The wishlist is stored on my account, so it is still there after a refresh. From Settings I can update my name and email or change my password after confirming the current one.
>
> Checkout sends only product IDs and quantities. The server calculates the price and total, checks and reserves stock, then opens Razorpay test checkout. I'll pay with a test card. The server verifies the signature and confirms the order. If I close the payment window instead, the order is cancelled and the stock is released. I can then see the order and its payment status in My Orders.

### 2:45–3:15 — Demo: staff and permissions

> As staff, I can create and edit products, update stock and change order status. I cannot delete products or open user management. If I try to open the admin URL directly, the frontend redirects me, and the API would return 403 anyway.
>
> As a customer, trying to open another customer's order returns 403. That ownership check is in the controller, not the UI.

### 3:15–4:15 — The most important logic

> The most important part is checkout. The server first validates the products and quantities. It uses database prices, not browser prices. Then, for each item, it runs one atomic MongoDB update: decrement quantity only if quantity is at least the requested amount. That prevents overselling when two customers order at the same time.
>
> Stock is reserved before Razorpay opens, so the customer is not charged for something that just sold out. The server creates the Razorpay order with the amount in paise. After payment, the browser sends the Razorpay IDs and signature, and the server recomputes the HMAC signature. Only a valid signature marks the order Paid and Confirmed. A webhook provides a second, reliable confirmation path.
>
> If a later item fails, it restores the stock already reduced. If saving the order fails, it restores everything. If the customer closes Razorpay, the order is cancelled and stock is restored. Unpaid orders also expire after 15 minutes. Cancelling a paid order calls the Razorpay refund API before restoring stock.
>
> One limitation: the local MongoDB is standalone and doesn't support transactions. So I use conditional updates and rollback. In production I would run a replica set and wrap the stock updates and order insert in a transaction.

### 4:15–4:45 — Design and learning

> On the frontend I used React Context for auth and cart state, a service layer for all API calls, and reusable UI components. The cart is stored per user in localStorage, so accounts don't share carts. The layout is responsive: the sidebar becomes a drawer on mobile, and tables become cards.
>
> I kept the code in plain JavaScript with small functions and comments only where the business logic is not obvious.

### 4:45–5:00 — Closing

> To summarise: StockFlow gives a small shop accurate stock, secure role-based access, Razorpay test payments and a complete customer order flow. The next improvements would be transactions, live payment operations and automated tests. Thank you — I'm happy to answer questions.

---

## 16. Possible interview questions and answers

### 1. Why did you use JWT in a cookie instead of localStorage?

> An httpOnly cookie cannot be read by JavaScript, so an XSS bug is less likely to leak the token. I set SameSite=Lax and Secure in production. The frontend uses `withCredentials` so the cookie is sent automatically.

### 2. How do you stop a customer from becoming an admin?

> Registration forces `role: "customer"` and ignores any role sent by the browser. Only an admin can change roles through a protected endpoint. The last admin cannot be demoted and an admin cannot change their own role.

### 3. Where is role-based authorization implemented?

> On the backend, using `protect` to identify the user and `authorize(...roles)` to check the role on each route. For customer orders, there is also an ownership check in `getOrderById`. The frontend guards are only for navigation.

### 4. How do you prevent overselling?

> Stock is reduced with a single conditional update: decrement only when `quantity >= requested`. MongoDB applies that atomically. If two requests race for the last unit, only one matches.

### 5. What happens if the second item in an order fails?

> The first item's stock was already reduced. The controller keeps a list of reduced items and adds them back before returning the error. If order creation fails, the same rollback runs.

### 6. Why not trust the total sent by the frontend?

> The browser can be modified. The backend ignores submitted prices and totals, loads the products, uses their current prices, and calculates the total itself.

### 7. Why store product name and price inside the order?

> Orders are historical. If the product is edited or deleted, the order must still show what the customer bought and the price they paid. The product reference is kept, but the snapshot is the source of truth for display.

### 8. How does the frontend know the user is logged in after a refresh?

> `AuthContext` calls `/api/auth/me` once on startup. The browser sends the cookie, the backend verifies it, and the user object is restored. While this is loading, protected routes show a loader instead of redirecting too early.

### 9. What is middleware in Express?

> A function that runs between the request and the controller. It receives `req`, `res` and `next`. It can inspect the request, stop it with a response, or call `next()` to continue. `protect` and `authorize` are middleware.

### 10. Why is stock status a virtual?

> It is computed from quantity and threshold, so it cannot become stale. Storing it would mean updating another field every time stock changes and risking inconsistency.

### 11. How is search implemented?

> A case-insensitive regular expression on name and SKU. I escape user input so it is treated as text, not a regex. Category is an exact match and sorting uses a whitelist.

### 12. How do you handle duplicate email and SKU?

> Both have unique indexes in MongoDB. The error handler catches code 11000 and returns a 409 with a clear message, and the frontend shows it in a toast.

### 13. What would you change for production?

> Use a MongoDB replica set and transactions for order and cancellation. Move Razorpay from test keys to live keys, monitor webhooks and add payment reconciliation. Add automated tests, refresh tokens and revocation, a CSRF token, image uploads, and email notifications.

### 14. Why did you use React Context instead of Redux?

> The shared state is small: the logged-in user and the cart. Context with custom hooks is enough and avoids extra dependencies and boilerplate. Redux would be justified for much larger state.

### 15. How does cancellation affect stock and payment?

> Cancelling an unpaid order adds each item's quantity back and marks the payment Failed. Cancelling a paid order calls the Razorpay refund API first, then restores stock and marks the payment Refunded. The order status becomes Cancelled, and the API rejects reopening it. Delivered orders cannot be cancelled.

### 16. What happens if a product is deleted?

> The product is removed from the catalog. Existing orders still display the snapshotted name, SKU and price. The populated product reference may be null, but the order details don't depend on it.

### 17. How is the cart isolated between accounts?

> The cart is stored in localStorage under a key that includes the user ID. When the user changes, the matching cart is loaded. The backend still validates stock and prices at checkout.

### 18. What was the hardest part?

> Getting checkout correct: validating stock, trusting only database prices, reserving stock safely without transactions, rolling back on failure, verifying Razorpay signatures, handling abandoned payments and refunding cancellations. That is the part I would most like to walk through in detail.

### 19. How do you know a Razorpay payment is genuine?

> The frontend sends `razorpay_order_id`, `razorpay_payment_id` and `razorpay_signature`. The server recomputes `HMAC-SHA256(order_id + "|" + payment_id, key_secret)` and compares it using a timing-safe comparison. The key secret never reaches the browser. The webhook uses a separate HMAC over the raw request body.

### 20. Why reserve stock before payment?

> Otherwise two customers could pay for the last item. Reserving first guarantees the stock, but it means abandoned checkouts temporarily hold inventory. I handle that with a 15-minute payment window and a background cleanup that cancels expired unpaid orders and restores stock.

### 21. What happens if the customer pays but closes the browser?

> Razorpay calls the configured webhook. The server verifies the webhook signature and marks the matching order Paid and Confirmed. The frontend signature check handles the normal case; the webhook is the backup. Locally, webhook testing needs a tunnel such as ngrok.

### 22. How are refunds handled when a paid order is cancelled?

> The server calls the Razorpay refund API for the order amount before restoring stock. If the refund fails, the cancellation is rejected, so the order remains confirmed and stock is not released. Seeded demo orders have no real Razorpay payment ID, so they are marked refunded directly.

### 23. Why not just trust the Razorpay success callback?

> The callback runs in the browser, and browser data can be modified. The signature check proves the payment details were signed by Razorpay using the server's secret. The server also controls the order amount, so the customer cannot change what they pay.

---

## Quick demo checklist

Before presenting:

- [ ] MongoDB is running.
- [ ] `npm run seed` has been run.
- [ ] `npm run dev` is running.
- [ ] `server/.env` has Razorpay test keys (`rzp_test_...`) and the API restarted.
- [ ] Razorpay test checkout loads; keep a test card/UPI ready.
- [ ] Optional: webhook secret and ngrok tunnel are configured.
- [ ] Logged out, so the login page is visible.
- [ ] Browser zoom is 100%; desktop window is wide enough for the sidebar.
- [ ] Internet is available for seeded product images (or the placeholder appears).
- [ ] Have the demo credentials open: `Admin@123`, `Staff@123`, `Customer@123`.
- [ ] Keep a second browser/profile ready for the customer demo if possible.
