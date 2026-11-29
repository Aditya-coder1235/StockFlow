import { Heart, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import ProductCard from "../components/products/ProductCard";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import PageHeader from "../components/ui/PageHeader";
import Spinner from "../components/ui/Spinner";
import useWishlist from "../hooks/useWishlist";

export default function Wishlist() {
  const { items, wishlistCount, isWishlistReady } = useWishlist();

  if (!isWishlistReady) {
    return (
      <div className="card p-10">
        <Spinner label="Loading your wishlist..." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Wishlist"
        description={
          wishlistCount > 0
            ? `${wishlistCount} saved product${wishlistCount === 1 ? "" : "s"} ready when you are.`
            : "Save products you want to come back to later."
        }
        actions={
          <Link to="/catalog">
            <Button variant="outline">
              <ShoppingBag className="h-4 w-4" />
              Browse catalog
            </Button>
          </Link>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart on any product to save it here for later."
          action={
            <Link to="/catalog">
              <Button>
                <ShoppingBag className="h-4 w-4" />
                Find products
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
