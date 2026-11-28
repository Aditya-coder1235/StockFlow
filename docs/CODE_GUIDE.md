# StockFlow Code Guide

This guide explains how the application fits together. It is written for a junior MERN developer who needs to present the project confidently.

---

## 1. The big picture

```text
Browser (React)
   │  axios request with credentials: true
   ▼
Express app (server/app.js)
   │  helmet → cors → json → cookieParser → rate limit
   ▼
Route (server/routes/*.js)
   │  protect → authorize(...)
   ▼
Controller (server/controllers/*.js)
   │  validation + business logic
   ▼
Mongoose model (server/models/*.js)
   │
   ▼
MongoDB
```

The response travels back the same way. The frontend stores the result in React state and re-renders the UI.

**Important idea:** the frontend is not trusted. It can hide buttons, but the backend always checks authentication, roles, stock, prices and ownership again.

---

## 2. Backend files

### `server.js`

- Loads environment variables with `dotenv/config`.
- Checks that `MONGO_URI` and `JWT_SECRET` exist.
- Connects to MongoDB.
- Starts Express on the configured port.

### `app.js`

Registers global middleware:

| Middleware | Purpose |
| --- | --- |
| `helmet()` | Sets security-related HTTP headers |
| `cors()` | Allows only the configured frontend origin, with cookies |
| `express.json()` | Parses JSON bodies, limited to 10kb |
| `cookieParser()` | Makes `req.cookies` available |
| `morgan()` | Request logging in development |
| `rateLimit()` | Slows down repeated login attempts |

Then mounts the route groups and finally the 404 and error handlers.

### Routes

Each file maps HTTP methods and URLs to controller functions and declares access rules:

```js
router.post("/", protect, authorize("admin", "staff"), createProduct);
router.delete("/:id", protect, authorize("admin"), deleteProduct);
```

Route order matters. `/products/categories` must be declared before `/products/:id`, otherwise Express would treat `categories` as an ID.

### Controllers

Controllers are the business layer. They:

- Read `req.body`, `req.params`, `req.query` and `req.user`.
- Validate input and business rules.
- Query or update MongoDB through Mongoose.
- Return a consistent JSON response.
- Throw `ApiError` for expected failures.

They do not contain UI concerns.

### `asyncHandler`

```js
const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
```

Without it, every async controller would need its own `try/catch`. With it, any rejected promise goes to the central error handler.

### `ApiError`

A tiny class that carries an HTTP status code:

```js
throw new ApiError(404, "Product not found");
```

The error handler reads `statusCode` and sends `{ success: false, message }`.

---

## 3. Middleware in plain language

Middleware is a function that runs **between** the request and the controller. It receives `(req, res, next)`.

- It can inspect or modify the request.
- It can stop the request by sending a response.
- It can continue by calling `next()`.

`protect` and `authorize` are middleware:

```js
export const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies.token;
  if (!token) throw new ApiError(401, "Not authorized. Please log in.");

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, "User no longer exists.");

  req.user = user; // available to every later middleware/controller
  next();
});

export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, "You do not have permission to do this."));
  }
  next();
};
```

Usage:

```js
router.get("/", protect, authorize("admin", "staff"), getOrders);
```

This reads as: "first make sure the user is logged in, then make sure their role is admin or staff, then run the controller."

---

## 4. Authentication flow

### Register

1. React sends `{ name, email, password }`.
2. The controller checks required fields and password length.
3. It checks for an existing email.
4. `User.create()` triggers the Mongoose pre-save hook:

```js
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});
```

5. The role is forced to `"customer"`. A user cannot register themselves as admin.
6. A JWT is signed and stored in a cookie.
7. The public user object is returned.

### Login

```js
const user = await User.findOne({ email }).select("+password");
if (!user || !(await user.comparePassword(password))) {
  throw new ApiError(401, "Invalid email or password");
}
```

`password` has `select: false`, so it is excluded by default. Login explicitly asks for it. The same generic error is used for unknown email and wrong password so attackers cannot discover which emails exist.

### JWT cookie

```js
res.cookie("token", token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
});
```

- `httpOnly` — JavaScript cannot read it, reducing the impact of XSS.
- `secure` — sent only over HTTPS in production.
- `sameSite: "lax"` — helps against cross-site request forgery.
- The frontend uses `withCredentials: true` so the browser sends it.

### Restoring the session

`AuthContext` calls `GET /api/auth/me` once when the app loads. If it succeeds, `user` is set. If it fails, `user` stays `null`. Protected routes wait for `loading` to become false before redirecting, which prevents a flash of the login page.

### Logout

The server clears the cookie. The frontend sets `user` to `null` and navigates to `/login`. The cart is stored per user ID, so the next account does not see the previous user's cart.

---

## 5. Role-based authorization

Three roles exist: `customer`, `staff`, `admin`.

| Action | Customer | Staff | Admin |
| --- | :---: | :---: | :---: |
| Browse catalog / cart / place order | Yes | — | — |
| View own orders | Yes | — | — |
| View all orders | — | Yes | Yes |
| Create / edit products | — | Yes | Yes |
| Delete products | — | — | Yes |
| View / update inventory | — | Yes | Yes |
| Update order status | — | Yes | Yes |
| List users / change roles | — | — | Yes |
| Dashboard | — | Yes | Yes |

Backend enforcement:

- `protect` proves **who** the user is.
- `authorize(...roles)` proves **what** they may do.
- `getOrderById` also checks **ownership**:

```js
const isOwner = order.customer._id.toString() === req.user._id.toString();
const isStaff = ["admin", "staff"].includes(req.user.role);
if (!isOwner && !isStaff) throw new ApiError(403, "You can only view your own orders");
```

Frontend enforcement:

- `ProtectedRoute` redirects unauthenticated users to `/login`.
- `RoleRoute` redirects users who open a page for another role.
- The sidebar shows only links for the current role.
- These guards improve UX; they are not the security boundary.

---

## 6. MongoDB models

### User

- `name`, `email` (unique, lowercase), `password` (hashed, `select: false`), `role`
- `timestamps: true` adds `createdAt` and `updatedAt`
- Method `comparePassword(plainPassword)`
- `toJSON` transform removes `password` as extra safety

### Product

- `name`, `sku` (unique, uppercase), `description`, `category`
- `price` (min 0.01), `quantity` (integer, min 0), `lowStockThreshold`
- `imageUrl`
- `timestamps: true`
- Virtual `stockStatus`:

```js
productSchema.virtual("stockStatus").get(function () {
  if (this.quantity === 0) return "Out of Stock";
  if (this.quantity <= this.lowStockThreshold) return "Low Stock";
  return "In Stock";
});
```

Virtuals are computed, not stored. They cannot become stale.

### Order

```js
{
  customer: ObjectId → User,
  items: [{
    product: ObjectId → Product,
    productName: String,
    sku: String,
    quantity: Number,
    unitPrice: Number
  }],
  totalAmount: Number,
  status: "Pending" | "Confirmed" | "Processing" | "Shipped" | "Delivered" | "Cancelled",
  createdAt, updatedAt
}
```

Why copy `productName`, `sku` and `unitPrice` into the order?

Because orders are historical records. If the product price changes tomorrow, an old order must still show the price the customer actually paid. This is called a **snapshot**. The `product` reference is kept for convenience, but the order does not depend on it.

### Relationships

```text
User 1 ──── many Order
Order 1 ──── many embedded items
Item many ── 1 Product (reference + snapshot)
```

---

## 7. Product CRUD flow

### Read / search / filter

`GET /api/products` builds a filter object:

```js
if (req.query.search) {
  const search = new RegExp(escapeRegex(req.query.search.trim()), "i");
  filter.$or = [{ name: search }, { sku: search }];
}
```

- `escapeRegex` prevents a user's search text from being treated as a regex.
- `category` is an exact match.
- `stock=low` uses `$expr` to compare `quantity` with `lowStockThreshold` in the database.
- Sorting uses a whitelist map, never raw user input.
- Pagination uses `skip` and `limit` and returns metadata.

### Create / update

- Only allowed fields are copied from `req.body` (`pickProductFields`). A user cannot inject `role` or other unexpected fields.
- Mongoose validators run on `save()`.
- Duplicate SKU errors (`code 11000`) become a clear `409 SKU already exists`.
- On update, the controller loads the document, assigns fields and saves, so validators and timestamps behave normally.

### Delete

Admin only. Past orders remain readable because they contain snapshots. The populated `product` field may become `null`, which is why order details display the snapshot fields.

---

## 8. Inventory flow

`GET /api/inventory` returns all products sorted by lowest quantity plus a summary.

`PATCH /api/inventory/:productId` accepts:

- `{ quantity: 20 }` — absolute replacement
- `{ adjustment: -1 }` — relative change
- `{ lowStockThreshold: 5 }` — update warning level

For a decrease, the query includes a stock guard:

```js
const query = { _id: productId };
if (adjustment < 0) query.quantity = { $gte: Math.abs(adjustment) };

await Product.findOneAndUpdate(
  query,
  { $inc: { quantity: adjustment } },
  { new: true, runValidators: true }
);
```

If no document matches, either the product does not exist or there is not enough stock. The controller checks which case it is and returns a clear error.

---

## 9. Order creation — the most important flow

`POST /api/orders` (customer only).

### Step 1 — Validate the shape

- `items` must be a non-empty array.
- Each item needs a valid MongoDB ObjectId and an integer quantity ≥ 1.
- Duplicate products are merged so the same product cannot bypass the stock check by appearing twice.

### Step 2 — Load products and check stock

```js
const products = await Product.find({ _id: { $in: ids } });
```

For each requested item:

- Product must still exist.
- Requested quantity must be ≤ current stock.

### Step 3 — Trust only the database for prices

```js
orderItems.push({
  product: product._id,
  productName: product.name,
  sku: product.sku,
  quantity: item.quantity,
  unitPrice: product.price,
});

totalAmount += product.price * item.quantity;
```

The browser may send `unitPrice` or `totalAmount`; the controller ignores them completely. A customer cannot buy a ₹5,999 watch for ₹1.

### Step 4 — Reduce stock atomically

For every item:

```js
const updatedProduct = await Product.findOneAndUpdate(
  { _id: item.product, quantity: { $gte: item.quantity } },
  { $inc: { quantity: -item.quantity } },
  { new: true }
);

if (!updatedProduct) {
  await restoreStock(reducedItems);
  throw new ApiError(400, "...not enough stock anymore...");
}

reducedItems.push({ product: item.product, quantity: item.quantity });
```

Why this is safe:

- The condition and decrement happen in **one** MongoDB operation.
- Two customers ordering the last item at the same time: only one update matches `quantity >= requested`; the other gets `null` and the order is rejected.
- Stock can never go negative through this path.

### Step 5 — Roll back on failure

If item 3 fails, items 1 and 2 were already reduced. `restoreStock(reducedItems)` adds them back before returning the error.

If `Order.create()` fails, the same rollback runs.

### Step 6 — Save the order

The order is created with status `"Pending"` and the server-calculated total. The response contains the saved order.

### Cancellation

- Cancelling restores stock once.
- A cancelled order cannot be reopened.
- A delivered order cannot be cancelled.

### The transaction limitation

Standalone MongoDB does not support multi-document transactions. This project uses conditional updates + rollback, which prevents overselling under normal operation but has a small crash window. In production:

1. Run MongoDB as a replica set.
2. Start a session.
3. Use `session.withTransaction(...)` for the stock updates and order insert.
4. Pass `{ session }` to every query in the transaction.

This is the correct answer if an interviewer asks, "What would you improve for production?"

---

## 10. Central error handling

`errorHandler` normalizes:

- `ApiError` → its status and message
- Mongoose `ValidationError` → 400 with joined messages
- `CastError` → 400 "Invalid ID format"
- Duplicate key (`11000`) → 409 with the field name
- Everything else → 500

Stack traces and internal details are not sent to the client. Server errors are logged.

---

## 11. Frontend architecture

### Entry point

`main.jsx` wraps the app in:

```jsx
<BrowserRouter>
  <AuthProvider>
    <CartProvider>
      <App />
      <Toaster />
    </CartProvider>
  </AuthProvider>
</BrowserRouter>
```

- `AuthProvider` must wrap `CartProvider` because the cart is scoped to the logged-in user.
- `Toaster` renders Sonner notifications.

### Routes

`App.jsx` groups routes:

- Public: `/login`, `/register`
- Any logged-in user: `/catalog`, `/catalog/:id`, `/orders/:id`
- Customer only: `/dashboard`, `/cart`, `/checkout`, `/orders`, `/profile`
- Staff + admin: `/admin`, `/admin/products`, `/admin/inventory`, `/admin/orders`
- Admin only: `/admin/users`

Nested `RoleRoute` elements render an `<Outlet />` only when the role is allowed.

### Service layer

Components never call Axios directly. They call functions such as:

```js
const data = await productService.getProducts({ search, page });
```

`services/api.js` creates one Axios instance:

```js
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  timeout: 15000,
});
```

It also listens for `401` responses on non-auth requests and dispatches an event. `AuthContext` listens and clears the user, so an expired session returns the UI to the login state.

`getErrorMessage(error)` extracts the backend message for toasts and banners.

### Contexts

**AuthContext**

- `user`, `loading`
- `login`, `register`, `logout`
- Role helpers: `isAdmin`, `isStaff`, `isCustomer`
- Loads `/auth/me` on startup

**CartContext**

- Items are stored per user in `localStorage` (`stockflow_cart_<userId>`).
- `addToCart`, `updateQuantity`, `removeFromCart`, `clearCart`
- Derived `itemCount` and `subtotal` via `useMemo`
- Quantities are clamped to the stock snapshot; the backend still revalidates.
- Toasts are shown for add/limit feedback.

### UI components

`components/ui` contains small reusable pieces:

- `Button`, `Input`, `Select`, `Textarea`
- `Card`, `CardHeader`
- `Badge`, `StockBadge`, `OrderStatusBadge`, `RoleBadge`
- `Modal`, `ConfirmDialog`
- `EmptyState`, `ErrorState`, `Spinner`, `Skeleton`
- `Pagination`, `SearchInput`, `ProductImage`, `StatCard`, `PageHeader`

Pages compose these instead of duplicating Tailwind classes.

---

## 12. React hooks used

### `useState`

Stores values that change and cause a re-render:

```js
const [products, setProducts] = useState([]);
const [loading, setLoading] = useState(true);
```

### `useEffect`

Runs side effects after render. Used for:

- Loading `/auth/me` on startup
- Fetching products when filters/page change
- Debouncing search
- Closing the mobile sidebar on route change
- Locking body scroll while a modal is open

Example:

```js
useEffect(() => {
  loadProducts();
}, [debouncedSearch, category, sort, page]);
```

Always include the values the effect depends on. The `loadProducts` function is intentionally not in the array to avoid an infinite loop; it is stable enough for this page-level use case. (A `useCallback` would also work but is unnecessary here.)

### `useMemo`

Computes derived values without recalculating on every render:

```js
const subtotal = useMemo(
  () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  [items]
);
```

Also used for inventory summaries and filtered inventory lists.

### `useContext` (through custom hooks)

`useAuth()` and `useCart()` wrap `useContext` and throw a helpful error if used outside their provider.

### `useParams`

Reads dynamic URL segments:

```js
const { id } = useParams(); // /orders/:id
```

### `useNavigate`

Programmatic navigation after login, logout or order creation.

### `useLocation`

Used by `ProtectedRoute` to remember the page the user tried to open, and by `Topbar` to highlight the current section.

### `useId`

`Input`, `Select` and `Textarea` generate a stable ID so labels are accessible even when the caller does not pass one.

### `useForm` (React Hook Form)

Handles form state, errors and submission:

```js
const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
  resolver: zodResolver(loginSchema),
});
```

### `useDebounce` (custom)

Delays the search term by 350ms so the API is not called on every keystroke.

---

## 13. Forms and validation

Frontend:

- Zod schemas define the rules.
- `zodResolver` connects Zod to React Hook Form.
- Errors appear under the relevant field.
- The server error is shown as a banner or toast (for example, duplicate SKU).

Backend:

- Mongoose schema validators catch invalid prices, negative quantities, missing fields and bad emails.
- Controllers add business checks (stock, ownership, role, duplicate records).
- The error handler turns them into consistent JSON.

Never rely on frontend validation alone. A user can call the API directly.

---

## 14. Responsive design decisions

- Sidebar is fixed on `lg` screens and becomes a slide-over drawer on mobile.
- Tables have a desktop `<table>` and a mobile card layout. This is easier to read than a horizontally squeezed table.
- Forms use one column on mobile and two or three columns on larger screens.
- Dashboard stat cards go 1 → 2 → 3/4 columns.
- Catalog goes 1 → 2 → 3 → 4 columns.
- The product form preview is sticky on desktop.
- Touch targets are at least ~36–40px.

---

## 15. How to explain this in an interview

A simple structure:

1. **Problem:** small shops need one place to track stock and orders, with different access for owners, staff and customers.
2. **Architecture:** React SPA → REST API → MongoDB. Auth with a JWT in an httpOnly cookie.
3. **Security:** `protect` identifies the user, `authorize` checks the role, ownership checks protect customer orders, and the server recalculates all prices.
4. **Trickiest part:** order creation. Explain validation, database prices, atomic conditional stock decrement, rollback and the standalone-transaction limitation.
5. **Trade-off:** snapshot order items so history stays correct after product edits.
6. **What I would improve:** replica-set transactions, CSRF token, refresh tokens, automated tests, image uploads.

If you can explain those six points and walk through `orderController.createOrder`, you are ready.
