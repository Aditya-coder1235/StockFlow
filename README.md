# StockFlow — Inventory & Order Management System

A small-shop inventory and order management application built with the **MERN stack**. It gives admins and staff a clean workspace for products, stock and orders, and gives customers a simple storefront with a cart, checkout and order tracking.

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

Run the seed script once to create these accounts, 14 products and 10 sample orders.

---

## Features

### Admin

- Dashboard with product, stock, order, pending, low-stock and out-of-stock cards
- Inventory overview bar chart and order status doughnut chart
- Recent orders and low-stock product list
- Create, view, edit and delete products
- Inventory management with quick `+ / -` adjustments and threshold editing
- View all orders and update order status
- View all registered users and change roles
- Admin-only user management page

### Staff

- Staff dashboard (same live shop metrics)
- Create and edit products
- Update stock quantities and low-stock thresholds
- View all customer orders and update order status
- **Cannot** delete products, manage users or change roles

### Customer

- Register, log in and log out
- Browse and search the catalog
- Filter by category and sort by name, price, stock or newest
- View product details and stock status
- Add to cart, change quantities and remove items
- Place an order and view order history
- View order details and follow status from Pending to Delivered
- Simple read-only profile

### Business rules

- Customers never send trusted prices or totals; the server calculates everything from the database.
- Stock is validated **and** reduced on the backend.
- Orders store a snapshot of product name, SKU, unit price and quantity at purchase time.
- Cancelling an order returns its items to stock.
- Cancelled orders cannot be reopened and delivered orders cannot be cancelled.
- SKUs and emails are unique.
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

No payment gateway, Redis, Docker or other extra services are required.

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
│       ├── context/              # AuthContext and CartContext
│       ├── hooks/                # useAuth, useCart, useDebounce
│       ├── pages/
│       │   ├── admin/            # Dashboard, products, inventory, orders, users
│       │   ├── auth/             # Login and Register
│       │   ├── customer/         # Dashboard, catalog, cart, checkout, orders
│       │   ├── NotFound.jsx
│       │   └── OrderDetails.jsx  # Shared by customers and staff/admin
│       ├── services/             # Axios instance + API service functions
│       ├── utils/                # Formatting, constants, navigation, stock helpers
│       ├── App.jsx               # All routes
│       └── main.jsx              # Providers and app entry point
├── server/                       # Express backend
│   ├── config/db.js              # MongoDB connection
│   ├── controllers/              # Request handlers / business logic
│   ├── middleware/               # protect, authorize, error handling
│   ├── models/                   # User, Product, Order
│   ├── routes/                   # API route definitions
│   ├── seed/seed.js              # Demo data
│   ├── utils/                    # ApiError, asyncHandler, JWT cookie, constants
│   ├── app.js                    # Express app and middleware
│   └── server.js                 # Starts the server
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
```

`client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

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
| POST | `/api/auth/logout` | Public | Clear the auth cookie |
| GET | `/api/auth/me` | Logged in | Return the current user |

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

### Orders

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/orders` | Customer | Place an order |
| GET | `/api/orders/my-orders` | Customer | Own orders + personal stats |
| GET | `/api/orders` | Staff, Admin | All orders |
| GET | `/api/orders/:id` | Owner, Staff, Admin | Single order |
| PATCH | `/api/orders/:id/status` | Staff, Admin | Update order status |

### Users

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/users` | Admin | List/search users |
| PATCH | `/api/users/:id/role` | Admin | Change a user's role |

### Dashboard

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/dashboard` | Staff, Admin | Stats, charts, recent orders, low stock |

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

### Order creation and stock validation

1. The browser sends only `{ product, quantity }` items.
2. The server validates product IDs and quantities, and merges duplicate products.
3. It loads the products and checks availability.
4. It builds order items using **database prices**, then calculates the total. Any prices or totals sent by the browser are ignored.
5. For each item, it runs an atomic conditional update:
   `{ quantity: { $gte: requested } } → { $inc: { quantity: -requested } }`
   This prevents two customers from overselling the same stock.
6. If a later item fails, previously reduced stock is restored.
7. The order is saved. If saving fails, stock is restored again.
8. Cancelling an order restores its stock once.

### Stock safety limitation

The local MongoDB setup is a **standalone server**, which does not support multi-document transactions. The project therefore uses the conditional atomic update plus rollback approach described above.

Limitations to be aware of:

- A server crash between two item updates could leave stock partly reduced.
- If restoring stock after a failed order also fails (for example, the database goes down), the data can be inconsistent.
- Cancellation restores stock and then saves the status. A crash between those steps is possible.

For production, run MongoDB as a replica set and wrap the stock reduction and order creation in a transaction. The business rules would stay the same; only the database calls would change. This trade-off is intentional and documented for the assignment.

### Data model relationships

- `User` 1 → many `Order`s (`Order.customer`)
- `Order` embeds `items`; each item references a `Product` but also stores `productName`, `sku`, `unitPrice` and `quantity`
- `Product` does not store orders

The copied item fields are deliberate: an old order must still show the correct name and price even if the product is edited or deleted later.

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
- Unique email and SKU indexes
- Request body size limit
- No `.env` files committed

**CSRF note:** the cookie is SameSite=Lax and the API only accepts JSON from the allowed frontend origin. For a high-security production app, add a CSRF token as well.

---

## Testing performed

### Backend integration checks — 59 passed

Tested with curl against a running server and seeded database:

- Register, duplicate email, login, wrong password, `/me`, logout, cookie clearing
- Unauthenticated and unauthorized access (401/403)
- Public product list, search by SKU, category filter, sorting, categories
- Staff create/edit, duplicate SKU, invalid price, negative stock
- Staff delete forbidden; admin delete allowed
- Inventory view and updates, over-decrease rejection, negative quantity rejection
- Customer order creation, server-side price calculation, stock reduction
- Out-of-stock, insufficient stock, empty cart, invalid ID and zero quantity rejection
- Order ownership (another customer gets 403)
- Staff order listing, customer order listing forbidden
- Status updates, invalid status, cancellation and stock restoration, reopening blocked
- Admin user listing, staff forbidden, role updates, invalid role, self-role change blocked
- Dashboard access for admin/staff, forbidden for customer

### Browser checks — 24 primary checks passed, plus registration and cart-isolation checks

Tested with headless Chrome (desktop 1440px and mobile 390px):

- Admin login, dashboard and both charts
- Product create, edit, search and delete through the UI
- Inventory quick adjustment
- Order status update
- User management page
- Customer login, catalog search, add to cart, quantity change, checkout, order details
- My Orders and Profile pages
- Customer redirected away from `/admin`
- Mobile sidebar and mobile product cards
- Staff cannot see Users navigation, cannot open user management, and sees no delete buttons
- Registration through the UI
- Cart isolation: two customers on the same browser do not see each other's carts, and a cart is restored after logging back in
- Production build succeeds

Only expected `401` responses from `/api/auth/me` appear in the browser console when logged out. No page/runtime errors were observed.

### Manual smoke test

1. `npm run seed`
2. `npm run dev`
3. Log in as the admin and check the dashboard.
4. Create a product, edit it, adjust its stock, then delete it.
5. Log in as a customer in another browser profile, add a product to the cart and place an order.
6. Check that stock decreased in the admin inventory.
7. Open the order as staff and change its status.
8. Cancel a pending order and confirm the stock is restored.
9. Try opening `/admin` as a customer — you should be redirected.

---

## Known limitations

- No payment processing (out of scope).
- No shipping address, delivery tracking or invoices.
- Profile editing is not implemented; roles are managed by an admin.
- Product images are URLs only; there is no file upload.
- Standalone MongoDB cannot use transactions; see the stock-safety limitation above.
- Order management filters by status only (no customer/date search).
- Inventory page loads all products (fine for a small shop); it does not paginate.
- Role changes apply to API access immediately, but the sidebar may need a refresh to reflect a new role.
- A product can be deleted while old orders reference it; order history still works because item details are snapshotted.
- The JWT lasts 7 days and there is no refresh-token or server-side revocation list.
- The production frontend is a single ~916 KB JavaScript chunk because Recharts is included; code splitting would reduce the initial download.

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

1. `server/server.js` — starts the app and database connection
2. `server/app.js` — Express middleware and route mounting
3. `server/models/User.js`, `Product.js`, `Order.js`
4. `server/middleware/auth.js` — `protect` and `authorize`
5. `server/controllers/authController.js`
6. `server/controllers/productController.js`
7. `server/controllers/inventoryController.js`
8. `server/controllers/orderController.js` — the most important business logic
9. `server/middleware/error.js`
10. `server/seed/seed.js`

**Frontend**

1. `client/src/main.jsx` — providers and entry point
2. `client/src/App.jsx` — all routes and role guards
3. `client/src/context/AuthContext.jsx` and `CartContext.jsx`
4. `client/src/services/api.js` — Axios setup
5. `client/src/components/layout/ProtectedRoute.jsx` and `RoleRoute.jsx`
6. `client/src/components/layout/AppLayout.jsx` / `Sidebar.jsx`
7. `client/src/pages/auth/Login.jsx`
8. `client/src/pages/customer/Catalog.jsx` and `Cart.jsx`
9. `client/src/pages/customer/Checkout.jsx`
10. `client/src/pages/admin/AdminDashboard.jsx`
11. `client/src/pages/admin/Inventory.jsx`
12. `client/src/pages/OrderDetails.jsx`

For a guided explanation, read [`docs/CODE_GUIDE.md`](docs/CODE_GUIDE.md) and [`PRESENTATION.md`](PRESENTATION.md).
