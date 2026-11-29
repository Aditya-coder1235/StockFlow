import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Heart,
  IndianRupee,
  Package,
  ShoppingBag,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "../../components/products/ProductCard";
import Button from "../../components/ui/Button";
import Card, { CardHeader } from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import OrderStatusBadge from "../../components/ui/OrderStatusBadge";
import { Skeleton } from "../../components/ui/Skeleton";
import StatCard from "../../components/ui/StatCard";
import useAuth from "../../hooks/useAuth";
import useCart from "../../hooks/useCart";
import useWishlist from "../../hooks/useWishlist";
import orderService from "../../services/orderService";
import productService from "../../services/productService";
import { formatCurrency, formatDate, shortOrderId, totalOrderItems } from "../../utils/format";

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export default function CustomerDashboard() {
  const { user } = useAuth();
  const { itemCount } = useCart();
  const { wishlistCount } = useWishlist();
  const [data, setData] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const [ordersData, productsData] = await Promise.all([
        orderService.getMyOrders({ limit: 5 }),
        productService.getProducts({ limit: 4, sort: "newest" }),
      ]);
      setData(ordersData);
      setProducts(productsData.products);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-xl lg:col-span-2" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadDashboard} />;
  }

  const stats = data?.stats || {};
  const recentOrders = data?.orders || [];

  const quickActions = [
    { label: "Browse products", to: "/catalog", icon: ShoppingBag },
    { label: `View cart (${itemCount})`, to: "/cart", icon: ShoppingCart },
    { label: `Wishlist (${wishlistCount})`, to: "/wishlist", icon: Heart },
    { label: "My orders", to: "/orders", icon: ClipboardList },
    { label: "My profile", to: "/profile", icon: UserRound },
  ];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[26px] bg-[#102e24] px-6 py-7 text-white shadow-xl shadow-emerald-950/[0.08] sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-lime-200/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-48 w-48 rounded-full bg-emerald-300/10 blur-2xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-lime-200">
              {greeting()}
            </p>
            <h1 className="mt-2 font-display text-3xl tracking-[-0.025em] sm:text-[38px]">
              {user.name}
            </h1>
            <p className="mt-2 max-w-lg text-sm leading-6 text-emerald-50/70">
              Find what you need, track your orders and keep an eye on your recent
              purchases.
            </p>
            <div className="mt-6">
              <Link to="/catalog">
                <Button variant="white" className="rounded-full px-5">
                  Start shopping
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
          <div className="hidden w-full max-w-[280px] rounded-2xl border border-white/10 bg-white/[0.065] p-4 backdrop-blur-sm sm:block">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-50/50">Your shop, at a glance</span>
              <span className="h-2 w-2 rounded-full bg-lime-300 ring-4 ring-lime-300/10" />
            </div>
            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <p className="font-display text-4xl text-white">{stats.totalOrders ?? 0}</p>
                <p className="mt-1 text-[11px] font-medium text-emerald-50/55">orders placed</p>
              </div>
              <div className="mb-1 flex items-center gap-2 rounded-xl bg-white/[0.08] px-3 py-2.5">
                <CheckCircle2 className="h-4 w-4 text-lime-200" />
                <span className="text-[10px] font-semibold text-white/85">{stats.deliveredOrders ?? 0} delivered</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[10px]">
              <span className="text-emerald-50/50">Still in progress</span>
              <span className="font-bold text-lime-200">{stats.pendingOrders ?? 0} orders</span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total orders"
          value={stats.totalOrders ?? 0}
          hint="All orders placed"
          icon={ClipboardList}
          tone="indigo"
        />
        <StatCard
          label="Pending"
          value={stats.pendingOrders ?? 0}
          hint="Waiting to be confirmed"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Delivered"
          value={stats.deliveredOrders ?? 0}
          hint="Completed orders"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Total spent"
          value={formatCurrency(stats.totalSpent ?? 0)}
          hint="Excluding cancelled orders"
          icon={IndianRupee}
          tone="violet"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent orders"
            description="Your latest purchases and their current status."
            action={
              <Link
                to="/orders"
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                View all
              </Link>
            }
          />
          {recentOrders.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={ClipboardList}
                title="No orders yet"
                description="Your orders will appear here after you place your first one."
                action={
                  <Link to="/catalog">
                    <Button size="sm">Browse products</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentOrders.map((order) => (
                <Link
                  key={order._id}
                  to={`/orders/${order._id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <Package className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {shortOrderId(order._id)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDate(order.createdAt)} · {totalOrderItems(order.items)} item(s)
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Quick actions" description="Jump to the things you use most." />
          <div className="space-y-2 p-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  to={action.to}
                  className="flex items-center gap-3 rounded-lg border border-slate-200 px-3.5 py-3 text-sm font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700"
                >
                  <Icon className="h-4 w-4 text-indigo-600" />
                  <span className="flex-1">{action.label}</span>
                  <ArrowRight className="h-4 w-4 text-slate-300" />
                </Link>
              );
            })}
          </div>
        </Card>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Fresh in the shop</h2>
            <p className="text-sm text-slate-500">A few recently added products.</p>
          </div>
          <Link
            to="/catalog"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            See all products
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
