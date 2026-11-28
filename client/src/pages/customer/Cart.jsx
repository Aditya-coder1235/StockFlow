import { useState } from "react";
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../../components/ui/Button";
import Card, { CardHeader } from "../../components/ui/Card";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import ProductImage from "../../components/ui/ProductImage";
import Spinner from "../../components/ui/Spinner";
import useCart from "../../hooks/useCart";
import { formatCurrency } from "../../utils/format";

export default function Cart() {
  const {
    items,
    itemCount,
    subtotal,
    isCartReady,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();
  const navigate = useNavigate();
  const [clearOpen, setClearOpen] = useState(false);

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
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900">
          Shopping cart
        </h1>
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Browse the catalog and add a few products to get started."
          action={
            <Link to="/catalog">
              <Button>Browse products</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const hasStockWarning = items.some((item) => item.quantity > item.stock);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Shopping cart
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {itemCount} item(s) in your cart
          </p>
        </div>
        <button
          type="button"
          onClick={() => setClearOpen(true)}
          className="text-sm font-medium text-red-600 hover:text-red-700"
        >
          Clear cart
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Cart items"
            description="Quantities are limited to the stock available when you added them."
          />
          <div className="divide-y divide-slate-100">
            {items.map((item) => (
              <div key={item.productId} className="flex gap-4 p-4 sm:p-5">
                <Link
                  to={`/catalog/${item.productId}`}
                  className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100"
                >
                  <ProductImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-full w-full"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/catalog/${item.productId}`}
                        className="line-clamp-1 text-sm font-semibold text-slate-900 hover:text-indigo-700"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">SKU: {item.sku}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatCurrency(item.price)} each · {item.stock} in stock
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center rounded-lg border border-slate-300">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="flex h-8 w-8 items-center justify-center text-slate-500 transition hover:bg-slate-50 disabled:opacity-40"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        disabled={item.quantity >= item.stock}
                        className="flex h-8 w-8 items-center justify-center text-slate-500 transition hover:bg-slate-50 disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {formatCurrency(item.price * item.quantity)}
                    </p>
                  </div>

                  {item.quantity > item.stock && (
                    <p className="mt-2 text-xs font-medium text-red-600">
                      Only {item.stock} available now. Please reduce the quantity.
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 px-5 py-4">
            <Link
              to="/catalog"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              ← Continue shopping
            </Link>
          </div>
        </Card>

        <div>
          <Card className="sticky top-24">
            <CardHeader title="Order summary" />
            <div className="space-y-3 p-5">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Items</span>
                <span className="font-medium text-slate-900">{itemCount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Subtotal</span>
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
              <p className="text-xs text-slate-500">
                Stock and prices are confirmed by the server when you place the order.
              </p>

              {hasStockWarning && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Some quantities exceed current stock. Update them before checkout.
                </p>
              )}

              <Button
                className="w-full"
                size="lg"
                disabled={hasStockWarning}
                onClick={() => navigate("/checkout")}
              >
                Proceed to checkout
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={() => {
          clearCart();
          setClearOpen(false);
        }}
        title="Clear your cart?"
        description="This removes every item from your cart. You can add them again from the catalog."
        confirmLabel="Clear cart"
      />
    </div>
  );
}
