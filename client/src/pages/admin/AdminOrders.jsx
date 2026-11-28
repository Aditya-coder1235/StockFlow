import { useEffect, useState } from "react";
import { Eye, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import OrderStatusBadge from "../../components/ui/OrderStatusBadge";
import PaymentStatusBadge from "../../components/ui/PaymentStatusBadge";
import PageHeader from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import orderService from "../../services/orderService";
import { ORDER_STATUSES } from "../../utils/constants";
import {
  formatCurrency,
  formatDate,
  shortOrderId,
  totalOrderItems,
} from "../../utils/format";

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await orderService.getAllOrders({
        status: status === "All" ? undefined : status,
        page,
        limit: 10,
      });
      setOrders(data.orders);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load orders.");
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
      <PageHeader
        title="Order management"
        description="Review every customer order and move it through the fulfilment process."
      />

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
        <Card>
          <TableSkeleton rows={7} columns={8} />
        </Card>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={status === "All" ? "No orders yet" : `No ${status.toLowerCase()} orders`}
          description={
            status === "All"
              ? "Orders placed by customers will appear here."
              : "Try another status filter."
          }
          action={
            status !== "All" && (
              <Button variant="outline" onClick={() => setStatus("All")}>
                View all orders
              </Button>
            )
          }
        />
      ) : (
        <Card>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="table-th">Order</th>
                  <th className="table-th">Customer</th>
                  <th className="table-th">Items</th>
                  <th className="table-th">Total</th>
                  <th className="table-th">Date</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Payment</th>
                  <th className="table-th text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order._id} className="transition hover:bg-slate-50">
                    <td className="table-td font-medium text-slate-900">
                      {shortOrderId(order._id)}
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
                    <td className="table-td text-slate-500">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="table-td">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="table-td">
                      <PaymentStatusBadge status={order.paymentStatus || "Not Required"} />
                    </td>
                    <td className="table-td text-right">
                      <Link to={`/admin/orders/${order._id}`}>
                        <Button size="sm" variant="outline">
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden">
            {orders.map((order) => (
              <div key={order._id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {shortOrderId(order._id)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {order.customer?.name || "—"} · {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus || "Not Required"} />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-sm text-slate-500">
                    {totalOrderItems(order.items)} item(s) ·{" "}
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </p>
                  <Link to={`/admin/orders/${order._id}`}>
                    <Button size="sm" variant="outline">
                      View
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onChange={setPage}
          />
        </Card>
      )}
    </div>
  );
}
