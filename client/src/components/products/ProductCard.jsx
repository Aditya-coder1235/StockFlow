import { Heart, ShoppingCart } from "lucide-react";
import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useCart from "../../hooks/useCart";
import useWishlist from "../../hooks/useWishlist";
import { formatCurrency } from "../../utils/format";
import Card from "../ui/Card";
import ProductImage from "../ui/ProductImage";
import StockBadge from "../ui/StockBadge";

export default function ProductCard({ product }) {
  const { isCustomer } = useAuth();
  const { addToCart } = useCart();
  const { isWishlisted, isPending, isWishlistReady, toggleWishlist } =
    useWishlist();
  const outOfStock = product.quantity === 0;
  const saved = isWishlisted(product._id);
  const pending = isPending(product._id);

  return (
    <Card className="group relative flex flex-col overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to={`/catalog/${product._id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-slate-100"
      >
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3">
          <StockBadge status={product.stockStatus} />
        </div>
      </Link>

      {isCustomer && (
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          disabled={pending || !isWishlistReady}
          aria-label={
            saved
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={saved}
          title={saved ? "Remove from wishlist" : "Add to wishlist"}
          className={`absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${
            saved
              ? "border-red-200 bg-red-50 text-red-600"
              : "border-slate-200 bg-white/90 text-slate-500 hover:border-red-200 hover:text-red-600"
          }`}
        >
          <Heart className="h-4 w-4" fill={saved ? "currentColor" : "none"} />
        </button>
      )}

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600">
          {product.category}
        </p>
        <Link to={`/catalog/${product._id}`}>
          <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-slate-900 hover:text-indigo-700">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-500">
          {product.description}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-base font-bold text-slate-900">
              {formatCurrency(product.price)}
            </p>
            <p className="text-[11px] text-slate-400">{product.quantity} in stock</p>
          </div>
          <button
            type="button"
            onClick={() => addToCart(product)}
            disabled={outOfStock}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {outOfStock ? "Sold out" : "Add"}
          </button>
        </div>
      </div>
    </Card>
  );
}
