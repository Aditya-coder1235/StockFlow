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
    <Card className="group relative flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-950/[0.07]">
      <Link
        to={`/catalog/${product._id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-[#f0f3ef]"
      >
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          className="h-full w-full transition duration-500 group-hover:scale-[1.06]"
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
          className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border shadow-md shadow-slate-900/[0.04] backdrop-blur transition disabled:cursor-not-allowed disabled:opacity-60 ${
            saved
              ? "border-red-200 bg-red-50 text-red-600"
              : "border-white/80 bg-white/90 text-slate-500 hover:border-red-200 hover:bg-white hover:text-red-600"
          }`}
        >
          <Heart className="h-4 w-4" fill={saved ? "currentColor" : "none"} />
        </button>
      )}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700">
          {product.category}
        </p>
        <Link to={`/catalog/${product._id}`}>
          <h3 className="mt-1.5 line-clamp-2 text-[15px] font-bold leading-5 text-slate-900 transition hover:text-indigo-700">
            {product.name}
          </h3>
        </Link>
        <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">
          {product.description}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-lg font-extrabold tracking-tight text-slate-900">
              {formatCurrency(product.price)}
            </p>
            <p className="text-[11px] text-slate-400">{product.quantity} in stock</p>
          </div>
          <button
            type="button"
            onClick={() => addToCart(product)}
            disabled={outOfStock}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-indigo-700 px-3.5 text-xs font-bold text-white shadow-sm shadow-indigo-900/10 transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {outOfStock ? "Sold out" : "Add"}
          </button>
        </div>
      </div>
    </Card>
  );
}
