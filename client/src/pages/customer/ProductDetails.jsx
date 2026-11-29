import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  Minus,
  Package,
  Pencil,
  Plus,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import ProductImage from "../../components/ui/ProductImage";
import Spinner from "../../components/ui/Spinner";
import StockBadge from "../../components/ui/StockBadge";
import useAuth from "../../hooks/useAuth";
import useCart from "../../hooks/useCart";
import useWishlist from "../../hooks/useWishlist";
import productService from "../../services/productService";
import { formatCurrency } from "../../utils/format";

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { isWishlisted, isPending, isWishlistReady, toggleWishlist } =
    useWishlist();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProduct = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await productService.getProductById(id);
      setProduct(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load this product.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) {
    return (
      <div className="card p-10">
        <Spinner label="Loading product..." />
      </div>
    );
  }

  if (error || !product) {
    return (
      <ErrorState
        message={error || "Product not found"}
        onRetry={loadProduct}
      />
    );
  }

  const outOfStock = product.quantity === 0;
  const maxQuantity = Math.max(product.quantity, 1);
  const saved = isWishlisted(product._id);
  const wishlistPending = isPending(product._id);

  const changeQuantity = (next) => {
    setQuantity(Math.max(1, Math.min(next, maxQuantity)));
  };

  return (
    <div>
      <Link
        to="/catalog"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to catalog
      </Link>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="aspect-square bg-slate-100">
            <ProductImage
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full"
            />
          </div>
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
              {product.category}
            </span>
            <StockBadge status={product.stockStatus} />
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {product.name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">SKU: {product.sku}</p>

          <p className="mt-5 text-3xl font-bold text-slate-900">
            {formatCurrency(product.price)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Price inclusive of all taxes</p>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <h2 className="text-sm font-semibold text-slate-900">Description</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{product.description}</p>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5">
              <Package className="h-4 w-4 text-indigo-600" />
              <div>
                <p className="text-xs font-medium text-slate-900">Availability</p>
                <p className="text-xs text-slate-500">
                  {outOfStock ? "Out of stock" : `${product.quantity} units in stock`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5">
              <Truck className="h-4 w-4 text-indigo-600" />
              <div>
                <p className="text-xs font-medium text-slate-900">Order handling</p>
                <p className="text-xs text-slate-500">Tracked from pending to delivery</p>
              </div>
            </div>
          </div>

          {product.stockStatus === "Low Stock" && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
              Only {product.quantity} left — order soon to avoid missing out.
            </div>
          )}

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-lg border border-slate-300">
                <button
                  type="button"
                  onClick={() => changeQuantity(quantity - 1)}
                  disabled={quantity <= 1}
                  className="flex h-10 w-10 items-center justify-center text-slate-500 transition hover:bg-slate-50 disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold text-slate-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => changeQuantity(quantity + 1)}
                  disabled={quantity >= product.quantity}
                  className="flex h-10 w-10 items-center justify-center text-slate-500 transition hover:bg-slate-50 disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <Button
                size="lg"
                className="flex-1"
                disabled={outOfStock}
                onClick={() => addToCart(product, quantity)}
              >
                <ShoppingCart className="h-4 w-4" />
                {outOfStock ? "Out of stock" : "Add to cart"}
              </Button>
              <Button
                size="lg"
                variant="outline"
                disabled={outOfStock}
                onClick={() => {
                  addToCart(product, quantity);
                  navigate("/cart");
                }}
              >
                Buy now
              </Button>
              {user.role === "customer" && (
                <Button
                  size="lg"
                  variant={saved ? "danger-outline" : "outline"}
                  disabled={wishlistPending || !isWishlistReady}
                  onClick={() => toggleWishlist(product)}
                  aria-pressed={saved}
                >
                  <Heart
                    className="h-4 w-4"
                    fill={saved ? "currentColor" : "none"}
                  />
                  {saved ? "Saved" : "Wishlist"}
                </Button>
              )}
            </div>
            {!outOfStock && (
              <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Stock is checked again when you place the order.
              </p>
            )}
          </div>

          {(user.role === "admin" || user.role === "staff") && (
            <Link
              to={`/admin/products/${product._id}/edit`}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              <Pencil className="h-4 w-4" />
              Edit this product
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
