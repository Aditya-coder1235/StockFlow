import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  BarChart3,
  Boxes,
  Clock,
  Download,
  IndianRupee,
  Package,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card, { CardHeader } from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import OrderStatusBadge from "../../components/ui/OrderStatusBadge";
import PageHeader from "../../components/ui/PageHeader";
import PaymentStatusBadge from "../../components/ui/PaymentStatusBadge";
import ProductImage from "../../components/ui/ProductImage";
import { Skeleton } from "../../components/ui/Skeleton";
import StatCard from "../../components/ui/StatCard";
import StockBadge from "../../components/ui/StockBadge";
import reportService from "../../services/reportService";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatNumber,
  shortOrderId,
  totalOrderItems,
} from "../../utils/format";

const RANGE_OPTIONS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "month", label: "This month" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom range" },
];

const STATUS_COLORS = {
  Pending: "#f59e0b",
  Confirmed: "#3b82f6",
  Processing: "#6366f1",
  Shipped: "#8b5cf6",
  Delivered: "#10b981",
  Cancelled: "#ef4444",
};

const PAYMENT_COLORS = {
  Pending: "#f59e0b",
  Paid: "#10b981",
  Failed: "#ef4444",
  Refunded: "#8b5cf6",
  "Not Required": "#94a3b8",
};

const toInputDate = (date) => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
};

const getTodayKey = () => toInputDate(new Date());

function RevenueTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const point = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-medium text-slate-900">{point.date}</p>
      <p className="mt-1 text-slate-600">
        Revenue:{" "}
        <span className="font-semibold text-slate-900">{formatCurrency(point.revenue)}</span>
      </p>
      <p className="text-slate-600">
        Paid orders: <span className="font-semibold text-slate-900">{point.orders}</span>
      </p>
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

const escapeCsvCell = (value) => {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
};

export default function AdminReports() {
  const [range, setRange] = useState("30d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);

  const loadReport = async () => {
    // Ignore a slow response if the user has already changed the filter.
    const requestId = ++requestIdRef.current;

    if (range === "custom" && (!customStart || !customEnd)) {
      setLoading(false);
      return;
    }

    if (range === "custom" && customStart > customEnd) {
      setLoading(false);
      setError("The start date cannot be after the end date.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const params =
        range === "custom"
          ? { startDate: customStart, endDate: customEnd }
          : { range };
      const result = await reportService.getReport(params);
      if (requestId !== requestIdRef.current) return;
      setData(result);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err.response?.data?.message || "Could not load the report.");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, customStart, customEnd]);

  const handleRangeChange = (event) => {
    const nextRange = event.target.value;
    setRange(nextRange);

    if (nextRange === "custom") {
      const end = getTodayKey();
      const start = new Date();
      start.setDate(start.getDate() - 29);
      setCustomStart((current) => current || toInputDate(start));
      setCustomEnd((current) => current || end);
    }
  };

  const handleExport = () => {
    if (!data) return;

    const rows = [
      ["StockFlow report", data.range.label],
      ["Period", `${data.range.startDate} to ${data.range.endDate}`],
      [],
      ["Summary"],
      ["Metric", "Value"],
      ["Total orders", data.summary.totalOrders],
      ["Paid orders", data.summary.paidOrders],
      ["Paid revenue (INR)", data.summary.paidRevenue],
      ["Average order value (INR)", data.summary.averageOrderValue],
      ["Units sold", data.summary.unitsSold],
      ["Refunded orders", data.summary.refundedOrders],
      ["Refunded amount (INR)", data.summary.refundedAmount],
      ["Awaiting payment", data.summary.awaitingPayment],
      ["Cancelled orders", data.summary.cancelledOrders],
      [],
      ["Top products"],
      ["Product", "SKU", "Units", "Revenue (INR)", "Orders"],
      ...data.topProducts.map((product) => [
        product.name,
        product.sku,
        product.quantity,
        product.revenue,
        product.orders,
      ]),
      [],
      ["Sales by category"],
      ["Category", "Units", "Revenue (INR)", "Orders"],
      ...data.categorySales.map((category) => [
        category.category,
        category.quantity,
        category.revenue,
        category.orders,
      ]),
      [],
      ["Recent orders"],
      ["Order", "Customer", "Date", "Items", "Total (INR)", "Status", "Payment"],
      ...data.recentOrders.map((order) => [
        shortOrderId(order._id),
        order.customer?.name || "",
        formatDate(order.createdAt),
        totalOrderItems(order.items),
        order.totalAmount,
        order.status,
        order.paymentStatus || "Not Required",
      ]),
    ];

    const csv = rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `stockflow-report-${data.range.startDate}-to-${data.range.endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success("Report exported");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & analytics"
        description="Understand sales, payments and stock performance for any period."
        actions={
          <>
            <Button variant="outline" onClick={loadReport} loading={loading}>
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Button onClick={handleExport} disabled={!data || loading}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </>
        }
      />

      <Card className="p-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full sm:w-48">
              <label htmlFor="report-range" className="label">
                Date range
              </label>
              <select
                id="report-range"
                className="input"
                value={range}
                onChange={handleRangeChange}
              >
                {RANGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {range === "custom" && (
              <>
                <div className="w-full sm:w-40">
                  <label htmlFor="report-start" className="label">
                    From
                  </label>
                  <input
                    id="report-start"
                    type="date"
                    className="input"
                    value={customStart}
                    max={customEnd || getTodayKey()}
                    onChange={(event) => setCustomStart(event.target.value)}
                  />
                </div>
                <div className="w-full sm:w-40">
                  <label htmlFor="report-end" className="label">
                    To
                  </label>
                  <input
                    id="report-end"
                    type="date"
                    className="input"
                    value={customEnd}
                    min={customStart || undefined}
                    max={getTodayKey()}
                    onChange={(event) => setCustomEnd(event.target.value)}
                  />
                </div>
              </>
            )}
          </div>

          {data && (
            <div className="text-xs text-slate-500 lg:text-right">
              <p className="font-medium text-slate-700">{data.range.label}</p>
              <p>
                {formatDate(data.range.startDate)} to {formatDate(data.range.endDate)}
              </p>
              <p className="mt-1">Revenue counts paid orders only.</p>
            </div>
          )}
        </div>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={loadReport} />
      ) : loading || !data ? (
        <ReportSkeleton />
      ) : (
        <ReportContent data={data} />
      )}
    </div>
  );
}

function ReportContent({ data }) {
  const {
    summary,
    revenueTrend,
    orderStatusBreakdown,
    paymentStatusBreakdown,
    topProducts,
    categorySales,
    recentOrders,
    inventory,
  } = data;

  const paymentChartData = paymentStatusBreakdown.filter((item) => item.count > 0);
  const totalOrdersInPaymentChart = paymentStatusBreakdown.reduce(
    (sum, item) => sum + item.count,
    0
  );
  const hasRevenue = revenueTrend.some((point) => point.revenue > 0);

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Paid revenue"
          value={formatCurrency(summary.paidRevenue)}
          hint={`${formatNumber(summary.paidOrders)} paid order(s)`}
          icon={IndianRupee}
          tone="emerald"
        />
        <StatCard
          label="Paid orders"
          value={formatNumber(summary.paidOrders)}
          hint={`${summary.paidOrderRate}% of ${formatNumber(summary.totalOrders)} orders`}
          icon={ShoppingBag}
          tone="indigo"
        />
        <StatCard
          label="Average order value"
          value={formatCurrency(summary.averageOrderValue)}
          hint="Per paid order"
          icon={TrendingUp}
          tone="violet"
        />
        <StatCard
          label="Units sold"
          value={formatNumber(summary.unitsSold)}
          hint="Across paid orders"
          icon={Package}
          tone="slate"
        />
        <StatCard
          label="Refunded"
          value={formatCurrency(summary.refundedAmount)}
          hint={`${formatNumber(summary.refundedOrders)} refunded order(s)`}
          icon={ArrowDownRight}
          tone="amber"
        />
        <StatCard
          label="Awaiting payment"
          value={formatNumber(summary.awaitingPayment)}
          hint="Unpaid orders in this period"
          icon={Clock}
          tone="red"
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Revenue trend"
            description={`Paid revenue by ${data.range.bucket === "month" ? "month" : "day"}.`}
          />
          <div className="h-80 p-4">
            {!hasRevenue ? (
              <EmptyState
                icon={BarChart3}
                title="No paid revenue in this period"
                description="Try a wider date range or wait for the first payment."
                className="h-full"
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={revenueTrend}
                  margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="reportRevenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={formatCompactCurrency}
                    width={68}
                  />
                  <Tooltip content={<RevenueTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fill="url(#reportRevenueFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Payment status"
            description="Orders in the selected period."
          />
          <div className="p-4">
            {totalOrdersInPaymentChart === 0 ? (
              <EmptyState title="No payment data" className="h-60" />
            ) : (
              <>
                <div className="relative h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentChartData}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={3}
                        isAnimationActive={false}
                      >
                        {paymentChartData.map((item) => (
                          <Cell key={item.status} fill={PAYMENT_COLORS[item.status]} />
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
                    <p className="text-xl font-bold text-slate-900">
                      {formatNumber(totalOrdersInPaymentChart)}
                    </p>
                    <p className="text-[10px] text-slate-500">orders</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {paymentStatusBreakdown.map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-2 text-slate-600">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: PAYMENT_COLORS[item.status] }}
                        />
                        {item.status === "Not Required" ? "No payment" : item.status}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {formatNumber(item.count)}
                      </span>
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
            title="Top products"
            description="Best sellers by paid revenue."
            action={
              <Link
                to="/admin/products"
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                View products
              </Link>
            }
          />
          {topProducts.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Package}
                title="No product sales yet"
                description="Paid products will be ranked here."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-slate-100 bg-slate-50/70">
                  <tr>
                    <th className="table-th">Product</th>
                    <th className="table-th">Units</th>
                    <th className="table-th">Orders</th>
                    <th className="table-th">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topProducts.map((product, index) => (
                    <tr
                      key={product.productId || `${product.sku}-${index}`}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="table-td">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-semibold text-indigo-700">
                            {index + 1}
                          </span>
                          <div>
                            <p className="font-medium text-slate-900">{product.name}</p>
                            <p className="text-xs text-slate-500">{product.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td">{formatNumber(product.quantity)}</td>
                      <td className="table-td">{formatNumber(product.orders)}</td>
                      <td className="table-td font-medium text-slate-900">
                        {formatCurrency(product.revenue)}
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
            title="Order status"
            description="All orders in the selected period."
          />
          <div className="space-y-4 p-5">
            {orderStatusBreakdown.map((item) => {
              const percent = summary.totalOrders
                ? Math.round((item.count / summary.totalOrders) * 100)
                : 0;

              return (
                <div key={item.status}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[item.status] }}
                      />
                      {item.status}
                    </span>
                    <span className="font-semibold text-slate-700">
                      {formatNumber(item.count)}{" "}
                      <span className="font-normal text-slate-400">({percent}%)</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                    <div
                      className="h-1.5 rounded-full"
                      style={{
                        width: `${percent}%`,
                        backgroundColor: STATUS_COLORS[item.status],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Sales by category"
            description="Paid revenue grouped by product category."
          />
          {categorySales.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Boxes}
                title="No category sales yet"
                description="Paid products will be grouped here."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {categorySales.map((category) => (
                <div
                  key={category.category}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {category.category}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatNumber(category.quantity)} unit(s) ·{" "}
                      {formatNumber(category.orders)} order(s)
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatCurrency(category.revenue)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Inventory snapshot"
            description="Current stock levels, not affected by the date filter."
            action={
              <Link
                to="/admin/inventory"
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                Manage
              </Link>
            }
          />
          <div className="p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Products</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {formatNumber(inventory.totalProducts)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Stock units</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {formatNumber(inventory.totalStockUnits)}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Stock value</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  {formatCurrency(inventory.stockValue)}
                </p>
              </div>
              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-xs text-amber-700">Low stock</p>
                <p className="mt-1 text-lg font-bold text-amber-800">
                  {formatNumber(inventory.lowStockProducts)}
                </p>
              </div>
              <div className="rounded-lg bg-red-50 p-3">
                <p className="text-xs text-red-700">Out of stock</p>
                <p className="mt-1 text-lg font-bold text-red-800">
                  {formatNumber(inventory.outOfStockProducts)}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Low stock alerts
                </p>
              </div>

              {inventory.lowStockList.length === 0 ? (
                <p className="rounded-lg bg-emerald-50 px-3 py-3 text-sm text-emerald-700">
                  All stock levels look healthy.
                </p>
              ) : (
                <div className="space-y-1">
                  {inventory.lowStockList.map((product) => (
                    <Link
                      key={product._id}
                      to={`/admin/products/${product._id}/edit`}
                      className="flex items-center gap-2.5 rounded-lg p-2 transition hover:bg-slate-50"
                    >
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-slate-100">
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
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Card>
      </section>

      <Card>
        <CardHeader
          title="Recent orders"
          description="The latest orders placed in the selected period."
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
              title="No orders in this period"
              description="Try a different date range."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="table-th">Order</th>
                  <th className="table-th">Customer</th>
                  <th className="table-th">Date</th>
                  <th className="table-th">Items</th>
                  <th className="table-th">Total</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Payment</th>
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
                    </td>
                    <td className="table-td">
                      <p className="text-slate-900">{order.customer?.name || "—"}</p>
                      <p className="text-xs text-slate-500">
                        {order.customer?.email || "—"}
                      </p>
                    </td>
                    <td className="table-td text-slate-500">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="table-td">{formatNumber(totalOrderItems(order.items))}</td>
                    <td className="table-td font-medium text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="table-td">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="table-td">
                      <PaymentStatusBadge status={order.paymentStatus || "Not Required"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
