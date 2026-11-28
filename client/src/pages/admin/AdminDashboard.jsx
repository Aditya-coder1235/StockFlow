import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  Clock,
  Package,
  PackageX,
  Plus,
  ShoppingBag,
  TriangleAlert,
  Users,
  Warehouse,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Button from "../../components/ui/Button";
import Card, { CardHeader } from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import OrderStatusBadge from "../../components/ui/OrderStatusBadge";
import PageHeader from "../../components/ui/PageHeader";
import ProductImage from "../../components/ui/ProductImage";
import { Skeleton } from "../../components/ui/Skeleton";
import StatCard from "../../components/ui/StatCard";
import StockBadge from "../../components/ui/StockBadge";
import useAuth from "../../hooks/useAuth";
import dashboardService from "../../services/dashboardService";
import {
  formatCurrency,
  formatDate,
  shortOrderId,
  totalOrderItems,
} from "../../utils/format";

const STATUS_COLORS = {
  Pending: "#f59e0b",
  Confirmed: "#3b82f6",
  Processing: "#6366f1",
  Shipped: "#8b5cf6",
  Delivered: "#10b981",
  Cancelled: "#ef4444",
};

export default function AdminDashboard() {
  const { user, isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await dashboardService.getDashboardStats();
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load the dashboard.");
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
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={loadDashboard} />;
  }

  const { stats, categoryOverview, statusDistribution, recentOrders, lowStockList } = data;
  const totalOrdersInChart = statusDistribution.reduce((sum, item) => sum + item.count, 0);

  const quickActions = [
    {
      label: "Add a product",
      description: "Create a new catalog item",
      to: "/admin/products/new",
      icon: Plus,
    },
    {
      label: "Update inventory",
      description: "Adjust stock and thresholds",
      to: "/admin/inventory",
      icon: Warehouse,
    },
    {
      label: "Review orders",
      description: "Manage the order queue",
      to: "/admin/orders",
      icon: ShoppingBag,
    },
    ...(isAdmin
      ? [
          {
            label: "Manage users",
            description: "Review roles and accounts",
            to: "/admin/users",
            icon: Users,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${isAdmin ? "Admin" : "Staff"} dashboard`}
        description={`Welcome back, ${user.name.split(" ")[0]}. Here is what is happening in the shop today.`}
        actions={
          <Link to="/admin/products/new">
            <Button>
              <Plus className="h-4 w-4" />
              Add product
            </Button>
          </Link>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total products"
          value={stats.totalProducts}
          hint="Active catalog items"
          icon={Package}
          tone="indigo"
        />
        <StatCard
          label="Total stock units"
          value={stats.totalStockUnits}
          hint="Across all products"
          icon={Boxes}
          tone="violet"
        />
        <StatCard
          label="Total orders"
          value={stats.totalOrders}
          hint="All orders on record"
          icon={ClipboardList}
          tone="slate"
        />
        <StatCard
          label="Pending orders"
          value={stats.pendingOrders}
          hint="Need confirmation"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Low stock products"
          value={stats.lowStockProducts}
          hint="At or below threshold"
          icon={AlertTriangle}
          tone="amber"
        />
        <StatCard
          label="Out of stock"
          value={stats.outOfStockProducts}
          hint="Unavailable right now"
          icon={PackageX}
          tone="red"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Inventory overview"
            description="Stock units grouped by product category."
          />
          <div className="h-72 p-4">
            {categoryOverview.length === 0 ? (
              <EmptyState title="No inventory data yet" className="h-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryOverview} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="_id"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: "#f8fafc" }}
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                    formatter={(value) => [`${value} units`, "Stock"]}
                  />
                  <Bar
                    dataKey="stock"
                    fill="#4f46e5"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={48}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Order status"
            description="Distribution of all orders by status."
          />
          <div className="p-4">
            {totalOrdersInChart === 0 ? (
              <EmptyState title="No orders yet" className="h-60" />
            ) : (
              <>
                <div className="relative h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusDistribution.filter((item) => item.count > 0)}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={3}
                        isAnimationActive={false}
                      >
                        {statusDistribution
                          .filter((item) => item.count > 0)
                          .map((item) => (
                            <Cell key={item.status} fill={STATUS_COLORS[item.status]} />
                          ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                        }}
                        formatter={(value, name) => [`${value} order(s)`, name]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-xl font-bold text-slate-900">{totalOrdersInChart}</p>
                    <p className="text-[10px] text-slate-500">orders</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                  {statusDistribution.map((item) => (
                    <div key={item.status} className="flex items-center gap-2 text-xs">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[item.status] }}
                      />
                      <span className="flex-1 text-slate-500">{item.status}</span>
                      <span className="font-semibold text-slate-700">{item.count}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent orders"
            description="The latest orders placed in the shop."
            action={
              <Link
                to="/admin/orders"
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                View all
              </Link>
            }
          />
          {recentOrders.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={ShoppingBag}
                title="No orders yet"
                description="New customer orders will appear here."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <th className="table-th">Order</th>
                    <th className="table-th">Customer</th>
                    <th className="table-th">Items</th>
                    <th className="table-th">Total</th>
                    <th className="table-th">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrders.map((order) => (
                    <tr key={order._id} className="transition hover:bg-slate-50">
                      <td className="table-td">
                        <Link
                          to={`/admin/orders/${order._id}`}
                          className="font-medium text-indigo-600 hover:text-indigo-700"
                        >
                          {shortOrderId(order._id)}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {formatDate(order.createdAt)}
                        </p>
                      </td>
                      <td className="table-td">
                        <p className="text-slate-900">{order.customer?.name || "—"}</p>
                        <p className="text-xs text-slate-500">
                          {order.customer?.email || "—"}
                        </p>
                      </td>
                      <td className="table-td">{totalOrderItems(order.items)}</td>
                      <td className="table-td font-medium text-slate-900">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="table-td">
                        <OrderStatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Low stock alerts"
            description="Products that need attention."
            action={
              <Link
                to="/admin/inventory"
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Manage
              </Link>
            }
          />
          {lowStockList.length === 0 ? (
            <div className="p-5">
              <div className="flex flex-col items-center rounded-lg bg-emerald-50 px-4 py-8 text-center">
                <Boxes className="h-8 w-8 text-emerald-500" />
                <p className="mt-2 text-sm font-medium text-emerald-800">
                  All stock levels look healthy
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStockList.map((product) => (
                <div key={product._id} className="flex items-center gap-3 px-5 py-3">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {product.quantity} left · threshold {product.lowStockThreshold}
                    </p>
                  </div>
                  <StockBadge status={product.stockStatus} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <TriangleAlert className="h-4 w-4 text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-900">Quick actions</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                to={action.to}
                className="card flex items-center gap-3 p-4 transition hover:border-indigo-200 hover:shadow-md"
              >
                <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{action.label}</p>
                  <p className="text-xs text-slate-500">{action.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
