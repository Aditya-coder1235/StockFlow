import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Mail,
  Package,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import OrderTimeline from "../components/orders/OrderTimeline";
import Button from "../components/ui/Button";
import Card, { CardHeader } from "../components/ui/Card";
import ErrorState from "../components/ui/ErrorState";
import OrderStatusBadge from "../components/ui/OrderStatusBadge";
import Select from "../components/ui/Select";
import Spinner from "../components/ui/Spinner";
import useAuth from "../hooks/useAuth";
import { getErrorMessage } from "../services/api";
import orderService from "../services/orderService";
import { ORDER_STATUSES } from "../utils/constants";
import {
  formatCurrency,
  formatDateTime,
  shortOrderId,
  totalOrderItems,
} from "../utils/format";

export default function OrderDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const isStaff = user.role === "admin" || user.role === "staff";
  const backTo = isStaff ? "/admin/orders" : "/orders";

  const [order, setOrder] = useState(null);
  const [statusDraft, setStatusDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadOrder = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await orderService.getOrderById(id);
      setOrder(data);
      setStatusDraft(data.status);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load this order.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleStatusUpdate = async () => {
    if (!statusDraft || statusDraft === order.status) return;
    setSaving(true);
    try {
      const data = await orderService.updateOrderStatus(order._id, statusDraft);
      setOrder(data.order);
      setStatusDraft(data.order.status);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-10">
        <Spinner label="Loading order..." />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div>
        <Link
          to={backTo}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to orders
        </Link>
        <ErrorState message={error || "Order not found"} onRetry={loadOrder} />
      </div>
    );
  }

  const itemCount = totalOrderItems(order.items);
  const canChangeStatus = order.status !== "Cancelled";

  return (
    <div>
      <Link
        to={backTo}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to orders
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Order {shortOrderId(order._id)}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <CalendarDays className="h-4 w-4" />
            Placed on {formatDateTime(order.createdAt)}
          </p>
        </div>
        {isStaff && (
          <div className="flex items-end gap-2">
            <Select
              label="Update status"
              value={statusDraft}
              onChange={(event) => setStatusDraft(event.target.value)}
              disabled={!canChangeStatus}
              className="min-w-40"
            >
              {ORDER_STATUSES.map((status) => (
                <option
                  key={status}
                  value={status}
                  disabled={order.status === "Delivered" && status === "Cancelled"}
                >
                  {status}
                </option>
              ))}
            </Select>
            <Button
              onClick={handleStatusUpdate}
              loading={saving}
              disabled={!canChangeStatus || statusDraft === order.status}
            >
              <RefreshCw className="h-4 w-4" />
              Update
            </Button>
          </div>
        )}
      </div>

      <Card className="mb-6 p-5">
        <OrderTimeline status={order.status} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Items in this order"
            description={`${itemCount} unit(s) across ${order.items.length} product line(s).`}
          />
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left">
              <thead className="border-b border-slate-100 bg-slate-50/70">
                <tr>
                  <th className="table-th">Product</th>
                  <th className="table-th">Quantity</th>
                  <th className="table-th">Unit price</th>
                  <th className="table-th text-right">Line total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <tr key={`${item.productName}-${item.sku}`}>
                    <td className="table-td">
                      <p className="font-medium text-slate-900">{item.productName}</p>
                      <p className="text-xs text-slate-500">SKU: {item.sku}</p>
                    </td>
                    <td className="table-td">{item.quantity}</td>
                    <td className="table-td">{formatCurrency(item.unitPrice)}</td>
                    <td className="table-td text-right font-medium text-slate-900">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 sm:hidden">
            {order.items.map((item) => (
              <div key={`${item.productName}-${item.sku}`} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">SKU: {item.sku}</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </p>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {item.quantity} × {formatCurrency(item.unitPrice)}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Order summary" />
            <div className="space-y-3 p-5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Items</span>
                <span className="font-medium text-slate-900">{itemCount}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base">
                <span className="font-semibold text-slate-900">Total</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Prices are stored at the time the order was placed.
              </p>
            </div>
          </Card>

          {isStaff ? (
            <Card>
              <CardHeader title="Customer" />
              <div className="space-y-3 p-5 text-sm">
                <p className="flex items-center gap-2 font-medium text-slate-900">
                  <UserRound className="h-4 w-4 text-indigo-600" />
                  {order.customer?.name || "Deleted user"}
                </p>
                <p className="flex items-center gap-2 text-slate-500">
                  <Mail className="h-4 w-4 text-slate-400" />
                  {order.customer?.email || "—"}
                </p>
                <p className="flex items-center gap-2 text-xs text-slate-400">
                  <Package className="h-3.5 w-3.5" />
                  Order ID: {order._id}
                </p>
              </div>
            </Card>
          ) : (
            <Card className="bg-slate-50/70">
              <div className="p-5 text-sm text-slate-600">
                <p className="font-medium text-slate-900">Need help with this order?</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Contact the shop with your order number and the team can check its
                  status for you.
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
