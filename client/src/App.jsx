import { Route, Routes } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import RoleRoute from "./components/layout/RoleRoute";
import LandingPage from "./pages/LandingPage";
import NotFound from "./pages/NotFound";
import OrderDetails from "./pages/OrderDetails";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminReports from "./pages/admin/AdminReports";
import CreateProduct from "./pages/admin/CreateProduct";
import EditProduct from "./pages/admin/EditProduct";
import Inventory from "./pages/admin/Inventory";
import StockMovements from "./pages/admin/StockMovements";
import RestockSuggestions from "./pages/admin/RestockSuggestions";
import Suppliers from "./pages/admin/Suppliers";
import Returns from "./pages/admin/Returns";
import UsersPage from "./pages/admin/Users";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Cart from "./pages/customer/Cart";
import Catalog from "./pages/customer/Catalog";
import Checkout from "./pages/customer/Checkout";
import CustomerDashboard from "./pages/customer/CustomerDashboard";
import MyOrders from "./pages/customer/MyOrders";
import ProductDetails from "./pages/customer/ProductDetails";
import Profile from "./pages/customer/Profile";
import Settings from "./pages/Settings";
import Wishlist from "./pages/Wishlist";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route element={<RoleRoute roles={["customer"]} />}>
            <Route path="/dashboard" element={<CustomerDashboard />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<MyOrders />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="/catalog" element={<Catalog />} />
          <Route path="/catalog/:id" element={<ProductDetails />} />
          <Route path="/orders/:id" element={<OrderDetails />} />
          <Route path="/settings" element={<Settings />} />

          <Route element={<RoleRoute roles={["admin", "staff"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/products" element={<AdminProducts />} />
            <Route path="/admin/products/new" element={<CreateProduct />} />
            <Route path="/admin/products/:id/edit" element={<EditProduct />} />
            <Route path="/admin/inventory" element={<Inventory />} />
            <Route path="/admin/movements" element={<StockMovements />} />
            <Route path="/admin/restock" element={<RestockSuggestions />} />
            <Route path="/admin/suppliers" element={<Suppliers />} />
            <Route path="/admin/returns" element={<Returns />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/orders/:id" element={<OrderDetails />} />
            <Route path="/admin/reports" element={<AdminReports />} />
          </Route>

          <Route element={<RoleRoute roles={["admin"]} />}>
            <Route path="/admin/users" element={<UsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
