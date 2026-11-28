import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  LockKeyhole,
  MapPin,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card, { CardHeader } from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ProductImage from "../../components/ui/ProductImage";
import Spinner from "../../components/ui/Spinner";
import useAuth from "../../hooks/useAuth";
import useCart from "../../hooks/useCart";
import { getErrorMessage } from "../../services/api";
import orderService from "../../services/orderService";
import paymentService from "../../services/paymentService";
import { formatCurrency, shortOrderId } from "../../utils/format";
import { loadRazorpay } from "../../utils/razorpay";

export default function Checkout() {
  const { user } = useAuth();
  const { items, itemCount, subtotal, isCartReady, clearCart } = useCart();
  const navigate = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [paymentConfig, setPaymentConfig] = useState(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    let active = true;

    paymentService
      .getPaymentConfig()
      .then((config) => {
        if (active) setPaymentConfig(config);
      })
      .catch(() => {
        if (active) {
          setPaymentConfig({
            enabled: false,
            testMode: false,
            error: "Could not load payment settings.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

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

  const openRazorpay = async (data) => {
    try {
      await loadRazorpay();
    } catch (loadError) {
      loadError.code = "PAYMENT_OPEN_FAILED";
      throw loadError;
    }

    return new Promise((resolve, reject) => {
      let settled = false;

      const settle = (callback, value) => {
        if (settled) return;
        settled = true;
        callback(value);
      };

      let checkout;
      try {
        checkout = new window.Razorpay({
          key: data.payment.keyId,
          amount: data.payment.amount,
          currency: data.payment.currency,
          name: "StockFlow",
          description: `Order ${shortOrderId(data.order._id)}`,
          order_id: data.payment.razorpayOrderId,
          prefill: {
            name: user.name,
            email: user.email,
          },
          notes: {
            orderId: data.order._id,
          },
          theme: {
            color: "#4f46e5",
          },
          retry: {
            enabled: true,
          },
          modal: {
            ondismiss: () => {
              const dismissError = new Error("Payment was cancelled.");
              dismissError.code = "PAYMENT_DISMISSED";
              settle(reject, dismissError);
            },
          },
          handler: async (response) => {
            try {
              const verified = await orderService.verifyPayment(data.order._id, response);
              settle(resolve, verified.order);
            } catch (verifyError) {
              verifyError.code = verifyError.code || "PAYMENT_VERIFY_FAILED";
              settle(reject, verifyError);
            }
          },
        });
      } catch (openError) {
        openError.code = "PAYMENT_OPEN_FAILED";
        settle(reject, openError);
        return;
      }

      checkout.on("payment.failed", (response) => {
        toast.error(
          response?.error?.description || "Payment failed. You can try again in the checkout window."
        );
      });

      checkout.open();
    });
  };

  const placeOrder = async () => {
    if (submittingRef.current) return;

    if (!paymentConfig?.enabled) {
      setError(
        "Online payment is not configured. Add Razorpay test keys to the server .env file."
      );
      return;
    }

    submittingRef.current = true;
    setPlacing(true);
    setError("");
    let createdOrder = null;

    try {
      const data = await orderService.createOrder(
        items.map((item) => ({
          product: item.productId,
          quantity: item.quantity,
        }))
      );

      createdOrder = data.order;
      const paidOrder = await openRazorpay(data);

      clearCart();
      toast.success("Payment successful. Your order is confirmed.");
      navigate(`/orders/${paidOrder._id}`, { replace: true });
    } catch (err) {
      if (
        createdOrder &&
        (err.code === "PAYMENT_DISMISSED" || err.code === "PAYMENT_OPEN_FAILED")
      ) {
        let released = true;
        try {
          await orderService.cancelPayment(createdOrder._id);
        } catch (cancelError) {
          released = false;
          console.error(cancelError);
        }

        setError(
          released
            ? "Payment was cancelled. Your stock has been released, so you can try again."
            : "Payment was cancelled, but we could not release the stock. Please contact the shop."
        );
        toast.info("Payment cancelled. No order was placed.");
      } else if (createdOrder && err.code === "PAYMENT_VERIFY_FAILED") {
        setError(
          "We could not verify the payment. Check My Orders before trying again so you do not pay twice."
        );
        toast.error("Payment verification failed. Check the order status.");
        navigate(`/orders/${createdOrder._id}`, { replace: true });
      } else {
        const message = getErrorMessage(err);
        setError(message);
        toast.error(message);

        if (createdOrder) {
          try {
            await orderService.cancelPayment(createdOrder._id);
          } catch (cancelError) {
            console.error(cancelError);
          }
        }
      }
    } finally {
      submittingRef.current = false;
      setPlacing(false);
    }
  };

  const paymentUnavailable = paymentConfig && !paymentConfig.enabled;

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
          Review your order and pay securely with Razorpay. The server re-checks stock and
          prices before creating the payment.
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
                    <p className="font-medium text-slate-900">Razorpay Checkout</p>
                    <p className="text-slate-500">
                      Pay with cards, UPI, netbanking or wallets.
                    </p>
                  </div>
                </div>

                {paymentConfig?.testMode && (
                  <Badge variant="amber">Test mode — no real money</Badge>
                )}

                {paymentConfig === null && (
                  <p className="text-xs text-slate-500">Checking payment settings...</p>
                )}

                {paymentUnavailable && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs leading-5 text-red-700">
                    {paymentConfig.error ||
                      "Online payment is not configured. Add Razorpay test keys to the server .env file."}
                  </p>
                )}

                <p className="flex items-start gap-1.5 text-xs text-slate-500">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  The payment signature is verified on the server before the order is
                  confirmed.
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
                  Stock is reserved when you continue to payment. If you close the payment
                  window, the reservation is released.
                </p>
              </div>

              <Button
                className="w-full"
                size="lg"
                loading={placing}
                disabled={!paymentConfig?.enabled}
                onClick={placeOrder}
              >
                <LockKeyhole className="h-4 w-4" />
                Pay {formatCurrency(subtotal)} with Razorpay
              </Button>

              <p className="text-center text-[11px] leading-4 text-slate-400">
                You will complete the payment in Razorpay&apos;s secure checkout.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
