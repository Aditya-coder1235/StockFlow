import { createContext, useEffect, useState } from "react";
import { toast } from "sonner";
import useAuth from "../hooks/useAuth";
import { getErrorMessage } from "../services/api";
import wishlistService from "../services/wishlistService";

export const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user, isCustomer } = useAuth();

  const [items, setItems] = useState([]);
  const [isWishlistReady, setIsWishlistReady] = useState(false);
  const [pendingIds, setPendingIds] = useState([]);

  // Load the signed-in customer's saved products. Staff, admin and logged-out
  // visitors simply get an empty, ready wishlist.
  useEffect(() => {
    let isActive = true;

    if (!user || !isCustomer) {
      setItems([]);
      setPendingIds([]);
      setIsWishlistReady(true);
      return () => {
        isActive = false;
      };
    }

    setIsWishlistReady(false);

    const loadWishlist = async () => {
      try {
        const data = await wishlistService.getWishlist();
        if (isActive) setItems(data.products || []);
      } catch (error) {
        if (isActive) {
          setItems([]);
          // A 401 already triggers the global logout event, so do not add a
          // second confusing error toast for an expired session.
          if (error.response?.status !== 401) {
            toast.error(getErrorMessage(error));
          }
        }
      } finally {
        if (isActive) setIsWishlistReady(true);
      }
    };

    loadWishlist();

    return () => {
      isActive = false;
    };
  }, [user, isCustomer]);

  const isWishlisted = (productId) => {
    return items.some((product) => product._id === productId);
  };

  const isPending = (productId) => {
    return pendingIds.includes(productId);
  };

  const toggleWishlist = async (product) => {
    if (!isCustomer || !isWishlistReady || !product?._id || isPending(product._id)) {
      return;
    }

    const wasSaved = isWishlisted(product._id);
    setPendingIds((current) => [...current, product._id]);

    try {
      const data = wasSaved
        ? await wishlistService.removeFromWishlist(product._id)
        : await wishlistService.addToWishlist(product._id);

      setItems(data.products || []);
      toast.success(wasSaved ? "Removed from wishlist" : "Added to wishlist");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPendingIds((current) => current.filter((id) => id !== product._id));
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        items,
        wishlistCount: items.length,
        isWishlistReady,
        isWishlisted,
        isPending,
        toggleWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}
