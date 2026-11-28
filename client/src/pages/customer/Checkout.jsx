import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card, { CardHeader } from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ProductImage from "../../components/ui/ProductImage";
import Spinner from "../../components/ui/Spinner";
import useAuth from "../../hooks/useAuth";
import useCart from "../../hooks/useCart";
import { getErrorMessage } from "../../services/api";
import orderService from "../../services/orderService";
import { formatCurrency } from "../../utils/format";

export default function Checkout() {
  const { user } = useAuth();
  const { items, itemCount, subtotal, isCartReady, clearCart } = useCart();
  const navigate = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  if (!isCartReady) {
    return (
      <div className="card p-10">
        <Spinner label="Loading your cart..." />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div>
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">Checkout</h1>
        <EmptyState
          icon={ShoppingBag}
          title="There is nothing to check out"
          description="Add products to your cart before placing an order."
          action={
            <Link to="/catalog">
              <Button>Browse products</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const placeOrder = async () => {
    setPlacing(true);
    setError("");
    try {
      const data = await orderService.createOrder(
        items.map((item) => ({
          product: item.productId,
          quantity: item.quantity,
        }))
      );
      clearCart();
      toast.success("Order placed successfully");
      navigate(`/orders/${data.order._id}`, { replace: true });
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div>
      <Link
        to="/cart"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to cart
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Checkout</h1>
        <p className="mt-1 text-sm text-slate-500">
          Review your order, then confirm. The server will re-check stock and prices.
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <Link to="/cart" className="ml-1 font-semibold underline">
            Update your cart
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader
              title="Order review"
              description={`${itemCount} item(s) ready to order.`}
            />
            <div className="divide-y divide-slate-100">
              {items.map((item) => (
                <div key={item.productId} className="flex items-center gap-4 px-5 py-4">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.sku} · {formatCurrency(item.price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-6 sm:grid-cols-2">
            <Card>
              <CardHeader title="Customer" />
              <div className="space-y-3 p-5 text-sm">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 text-indigo-600" />
                  <div>
                    <p className="font-medium text-slate-900">{user.name}</p>
                    <p className="text-slate-500">{user.email}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  This demo stores the order against your account. No shipping address is
                  collected.
                </p>
              </div>
            </Card>

            <Card>
              <CardHeader title="Payment" />
              <div className="space-y-3 p-5 text-sm">
                <div className="flex items-start gap-2.5">
                  <CreditCard className="mt-0.5 h-4 w-4 text-indigo-600" />
                  <div>
                    <p className="font-medium text-slate-900">No payment collected</p>
                    <p className="text-slate-500">Payment processing is out of scope.</p>
                  </div>
                </div>
                <p className="flex items-start gap-1.5 text-xs text-slate-500">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Your order is saved to the database immediately.
                </p>
              </div>
            </Card>
          </div>
        </div>

        <div>
          <Card className="sticky top-24">
            <CardHeader title="Order total" />
            <div className="space-y-3 p-5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Items ({itemCount})</span>
                <span className="font-medium text-slate-900">
                  {formatCurrency(subtotal)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base">
                <span className="font-semibold text-slate-900">Total</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(subtotal)}
                </span>
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">
                <p className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Prices and stock are validated again by the backend. If stock changed,
                  the order will be rejected and you can update your cart.
                </p>
              </div>

              <Button
                className="w-full"
                size="lg"
                loading={placing}
                onClick={placeOrder}
              >
                Place order · {formatCurrency(subtotal)}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
