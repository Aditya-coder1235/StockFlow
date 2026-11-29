import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Mail,
  Package,
  PackageCheck,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import OrderTimeline from "../components/orders/OrderTimeline";
import Button from "../components/ui/Button";
import Card, { CardHeader } from "../components/ui/Card";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import ErrorState from "../components/ui/ErrorState";
import OrderStatusBadge from "../components/ui/OrderStatusBadge";
import PaymentStatusBadge from "../components/ui/PaymentStatusBadge";
import Select from "../components/ui/Select";
import Input from "../components/ui/Input";
import Spinner from "../components/ui/Spinner";
import useAuth from "../hooks/useAuth";
import { getErrorMessage } from "../services/api";
import orderService from "../services/orderService";
import * as returnService from "../services/returnService";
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
  const [cancelling, setCancelling] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [error, setError] = useState("");
  const [returnRequests, setReturnRequests] = useState([]);
  const [returnType, setReturnType] = useState("Refund");
  const [returnReason, setReturnReason] = useState("");
  const [returnQuantities, setReturnQuantities] = useState({});
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await orderService.getOrderById(id);
      setOrder(data);
      setStatusDraft(data.status);
      if (!isStaff) {
        const returnData = await returnService.getReturnsForOrder(id);
        setReturnRequests(returnData.returns);
      }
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

  const handleCancelUnpaid = async () => {
    setCancelling(true);
    try {
      const data = await orderService.cancelPayment(order._id);
      setOrder(data.order);
      setStatusDraft(data.order.status);
      setCancelOpen(false);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleReturnRequest = async () => {
    const items = order.items.map((item, orderItemIndex) => ({ orderItemIndex, quantity: Number(returnQuantities[orderItemIndex] || 0) })).filter((item) => item.quantity > 0);
    if (!items.length) { toast.error("Choose at least one item and quantity to return"); return; }
    if (returnReason.trim().length < 5) { toast.error("Please explain the reason for your return"); return; }
    setSubmittingReturn(true);
    try {
      const result = await returnService.createReturnRequest(order._id, {
        type: returnType,
        reason: returnReason.trim(),
        items,
      });
      setReturnRequests((current) => [result.returnRequest, ...current]);
      setReturnReason("");
      setReturnQuantities({});
      toast.success("Return request submitted for review");
    } catch (err) { toast.error(getErrorMessage(err)); }
    finally { setSubmittingReturn(false); }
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
  const canCancelUnpaid =
    !isStaff &&
    order.status === "Pending" &&
    ["Pending", "Failed"].includes(order.paymentStatus);
  const returnRequestedByIndex = {};
  returnRequests
    .filter((request) => request.status !== "Rejected" && !(request.type === "Exchange" && request.status === "Completed"))
    .forEach((request) => {
    request.items.forEach((item) => {
      returnRequestedByIndex[item.orderItemIndex] = (returnRequestedByIndex[item.orderItemIndex] || 0) + item.quantity;
    });
  });
  const canRequestReturn = !isStaff && order.status === "Delivered" && order.paymentStatus === "Paid";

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
            <PaymentStatusBadge status={order.paymentStatus || "Not Required"} />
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

      {!isStaff && (
        <Card className="mb-6 overflow-hidden">
          <CardHeader
            title="Returns & exchanges"
            description="Request a refund or replacement after delivery. The shop reviews each request and inspects returned items before updating stock or issuing a refund."
          />
          {returnRequests.length > 0 && (
            <div className="space-y-3 border-b border-slate-100 p-5">
              <h2 className="text-sm font-bold text-slate-900">Your requests</h2>
              {returnRequests.map((request) => (
                <div key={request._id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{request.type} · {request.status}</p>
                    {request.type === "Refund" && <p className="text-xs font-medium text-slate-600">{formatCurrency(request.refundAmount)} · {request.refundStatus}</p>}
                  </div>
                  {request.type === "Exchange" && (
                    <div className="mt-3 rounded-lg bg-indigo-50 p-3">
                      <p className="text-sm font-semibold text-indigo-950">Replacement for order {shortOrderId(order._id)}</p>
                      <div className="mt-2 space-y-1">
                        {request.exchangeItems.map((item) => (
                          <p key={item.sku} className="text-xs text-indigo-900">
                            {item.quantity} x {item.productName} ({item.sku})
                          </p>
                        ))}
                      </div>
                      <p className="mt-2 text-xs text-indigo-800">
                        {request.status === "Requested" && "Waiting for the shop to review your exchange request."}
                        {request.status === "Approved" && "Approved. The shop is waiting to receive and inspect your returned item."}
                        {request.status === "Receiving" && "Your returned item is being inspected."}
                        {request.status === "Received" && "Your return was inspected. The replacement is being prepared by the shop."}
                        {request.status === "Completed" && "The shop marked your replacement as fulfilled. Contact the shop for delivery or tracking details."}
                        {request.status === "Rejected" && "The shop declined this exchange request."}
                      </p>
                      <p className="mt-1 text-[11px] text-indigo-700">Exchange progress is shown here under this original order. There is no separate order number or carrier tracking in the system.</p>
                    </div>
                  )}
                  <p className="mt-1 text-xs text-slate-500">{request.reason}</p>
                  <div className="mt-2 space-y-1 text-xs text-slate-600">
                    {request.items.map((item) => <p key={`${item.sku}-${item.orderItemIndex}`}>{item.quantity} × {item.productName}{item.condition !== "Uninspected" ? ` · ${item.condition}${item.restock ? " · restocked" : " · not restocked"}` : ""}</p>)}
                    {request.exchangeItems.map((item) => <p key={item.sku}>Replacement: {item.quantity} × {item.productName}</p>)}
                  </div>
                  {request.refundFailureReason && <p className="mt-2 text-xs text-amber-700">{request.refundFailureReason}</p>}
                  {request.manualRefundReference && <p className="mt-2 text-xs text-slate-500">Refund reference: {request.manualRefundReference}</p>}
                </div>
              ))}
            </div>
          )}
          {canRequestReturn ? (
            <div className="space-y-4 p-5">
              {order.items.some((item, index) => item.quantity > (returnRequestedByIndex[index] || 0)) ? <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select label="Request type" value={returnType} onChange={(event) => setReturnType(event.target.value)}>
                    <option value="Refund">Return for refund</option>
                    <option value="Exchange">Exchange for the same product</option>
                  </Select>
                  <label className="block"><span className="label">Reason</span><textarea className="input min-h-10" rows="2" maxLength={500} value={returnReason} onChange={(event) => setReturnReason(event.target.value)} placeholder="Tell us why you are returning these items" /></label>
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-800">Items to return</p>
                  <div className="space-y-2">
                    {order.items.map((item, index) => {
                      const available = Math.max(item.quantity - (returnRequestedByIndex[index] || 0), 0);
                      if (!available) return null;
                      return <div key={`${item.sku}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
                        <div><p className="text-sm font-medium text-slate-900">{item.productName}</p><p className="text-xs text-slate-500">{item.sku} · {available} unit(s) available to return</p></div>
                        <Input aria-label={`Quantity to return for ${item.productName}`} type="number" min="0" max={available} step="1" value={returnQuantities[index] ?? 0} onChange={(event) => setReturnQuantities((current) => ({ ...current, [index]: event.target.value }))} className="w-24" />
                      </div>;
                    })}
                  </div>
                </div>
                {returnType === "Exchange" && <p className="rounded-lg bg-blue-50 px-3 py-2 text-xs leading-5 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300">An exchange replaces each returned unit with the same product and SKU. Replacement stock is reserved after the shop receives and inspects the return.</p>}
                <Button onClick={handleReturnRequest} loading={submittingReturn}>
                  <PackageCheck className="h-4 w-4" />Submit request
                </Button>
              </> : <p className="text-sm text-slate-500">All quantities on this order already have a return or exchange request.</p>}
            </div>
          ) : <div className="px-5 pb-5 text-xs text-slate-500">Return and exchange requests are available after an order is delivered and paid.</div>}
        </Card>
      )}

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

          <Card>
            <CardHeader title="Payment" />
            <div className="space-y-3 p-5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Status</span>
                <PaymentStatusBadge status={order.paymentStatus || "Not Required"} />
              </div>

              {order.paidAt && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Paid on</span>
                  <span className="text-right text-xs font-medium text-slate-700">
                    {formatDateTime(order.paidAt)}
                  </span>
                </div>
              )}

              {order.razorpayPaymentId && (
                <div>
                  <p className="text-xs text-slate-500">Razorpay payment ID</p>
                  <p className="break-all text-xs font-medium text-slate-700">
                    {order.razorpayPaymentId}
                  </p>
                </div>
              )}

              {order.razorpayRefundId && (
                <div>
                  <p className="text-xs text-slate-500">Refund ID</p>
                  <p className="break-all text-xs font-medium text-slate-700">
                    {order.razorpayRefundId}
                  </p>
                </div>
              )}

              {order.paymentStatus === "Pending" && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-700">
                  Payment is still pending. Complete it from checkout, or cancel this unpaid
                  order to release the stock.
                </p>
              )}

              {order.paymentStatus === "Failed" && order.paymentFailureReason && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs leading-5 text-red-700">
                  {order.paymentFailureReason}
                </p>
              )}

              {canCancelUnpaid && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setCancelOpen(true)}
                >
                  Cancel unpaid order
                </Button>
              )}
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

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancelUnpaid}
        title="Cancel unpaid order?"
        description="This releases the reserved stock and cannot be undone. You can place a new order at any time."
        confirmLabel="Cancel order"
        loading={cancelling}
      />
    </div>
  );
}
