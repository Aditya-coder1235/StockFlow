import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  Package,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import OrderStatusBadge from "../../components/ui/OrderStatusBadge";
import PaymentStatusBadge from "../../components/ui/PaymentStatusBadge";
import Pagination from "../../components/ui/Pagination";
import { Skeleton } from "../../components/ui/Skeleton";
import StatCard from "../../components/ui/StatCard";
import orderService from "../../services/orderService";
import { ORDER_STATUSES } from "../../utils/constants";
import {
  formatCurrency,
  formatDate,
  shortOrderId,
  totalOrderItems,
} from "../../utils/format";

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({});
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await orderService.getMyOrders({
        status: status === "All" ? undefined : status,
        page,
        limit: 6,
      });
      setOrders(data.orders);
      setStats(data.stats);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, page]);

  const filters = ["All", ...ORDER_STATUSES];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My orders</h1>
          <p className="mt-1 text-sm text-slate-500">
            Follow every order and return request from here.
          </p>
        </div>
        <Button variant="outline" onClick={loadOrders} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh status
        </Button>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total orders"
          value={stats.totalOrders ?? 0}
          icon={ClipboardList}
          tone="indigo"
        />
        <StatCard
          label="Pending"
          value={stats.pendingOrders ?? 0}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Delivered"
          value={stats.deliveredOrders ?? 0}
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Total spent"
          value={formatCurrency(stats.totalSpent ?? 0)}
          icon={IndianRupee}
          tone="violet"
        />
      </div>

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {filters.map((filter) => (
          <button
            key={filter}
            type="button"
            onClick={() => {
              setStatus(filter);
              setPage(1);
            }}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              status === filter
                ? "bg-indigo-600 text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={status === "All" ? "No orders yet" : `No ${status.toLowerCase()} orders`}
          description={
            status === "All"
              ? "Once you place an order, it will show up here."
              : "Try another status filter to see your other orders."
          }
          action={
            status === "All" ? (
              <Link to="/catalog">
                <Button>Browse products</Button>
              </Link>
            ) : (
              <Button variant="outline" onClick={() => setStatus("All")}>
                View all orders
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {orders.map((order) => {
              const latestReturn = order.returnRequests?.[0];
              const itemCount = totalOrderItems(order.items);
              const previewItems = order.items
                .slice(0, 2)
                .map((item) => item.productName)
                .join(", ");
              const extra = order.items.length > 2 ? ` +${order.items.length - 2} more` : "";

              return (
                <Card key={order._id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <Package className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {shortOrderId(order._id)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Placed on {formatDate(order.createdAt)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {["Pending", "Failed"].includes(order.paymentStatus) && (
                        <PaymentStatusBadge status={order.paymentStatus} />
                      )}
                      <OrderStatusBadge status={order.status} />
                      {latestReturn && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
                          {latestReturn.type === "Exchange" ? "Exchange" : "Return"}: {latestReturn.status}
                          {latestReturn.refundStatus && latestReturn.refundStatus !== "Not Applicable"
                            ? ` · Refund ${latestReturn.refundStatus}`
                            : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {itemCount} item(s)
                      </p>
                      <p className="mt-0.5 truncate text-sm text-slate-700">
                        {previewItems}
                        <span className="text-slate-400">{extra}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="text-base font-bold text-slate-900">
                        {formatCurrency(order.totalAmount)}
                      </p>
                      <Link to={`/orders/${order._id}`}>
                        <Button size="sm" variant="outline">
                          View details
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          <div className="mt-4 rounded-xl border border-slate-200 bg-white">
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onChange={setPage}
            />
          </div>
        </>
      )}
    </div>
  );
}
