import { createContext, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import useAuth from "../hooks/useAuth";

export const CartContext = createContext(null);

const readStoredCart = (storageKey) => {
  if (!storageKey) return [];
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
};

export function CartProvider({ children }) {
  const { user } = useAuth();
  const storageKey = user ? `stockflow_cart_${user._id}` : null;

  const [items, setItems] = useState([]);
  const [activeKey, setActiveKey] = useState(null);

  // The cart is ready only after the current user's saved cart has been loaded.
  // Pages use this to show a loader instead of a misleading "empty cart".
  const isCartReady = activeKey === storageKey;

  // Load the signed-in user's cart. Carts are stored per user so two accounts
  // on the same browser never see each other's items.
  useEffect(() => {
    if (!storageKey) {
      setItems([]);
      setActiveKey(null);
      return;
    }
    setItems(readStoredCart(storageKey));
    setActiveKey(storageKey);
  }, [storageKey]);

  // Save only after the matching user's cart has been loaded.
  useEffect(() => {
    if (activeKey && activeKey === storageKey) {
      localStorage.setItem(activeKey, JSON.stringify(items));
    }
  }, [items, activeKey, storageKey]);

  const addToCart = (product, quantity = 1) => {
    if (!isCartReady) {
      toast.info("Your cart is still loading. Please try again.");
      return;
    }
    if (product.quantity <= 0) {
      toast.error("This product is out of stock");
      return;
    }

    const existing = items.find((item) => item.productId === product._id);
    const currentQuantity = existing?.quantity || 0;

    if (currentQuantity >= product.quantity) {
      toast.warning(`Only ${product.quantity} unit(s) available`);
      return;
    }

    const nextQuantity = Math.min(currentQuantity + quantity, product.quantity);

    setItems((currentItems) => {
      const found = currentItems.find((item) => item.productId === product._id);
      if (found) {
        return currentItems.map((item) =>
          item.productId === product._id
            ? { ...item, quantity: nextQuantity, stock: product.quantity }
            : item
        );
      }

      return [
        ...currentItems,
        {
          productId: product._id,
          name: product.name,
          sku: product.sku,
          price: product.price,
          imageUrl: product.imageUrl,
          quantity: nextQuantity,
          stock: product.quantity,
        },
      ];
    });

    toast.success(`${product.name} added to cart`);
  };

  const updateQuantity = (productId, quantity) => {
    setItems((currentItems) =>
      currentItems.map((item) => {
        if (item.productId !== productId) return item;
        const next = Math.max(1, Math.min(Number(quantity), item.stock));
        return { ...item, quantity: next };
      })
    );
  };

  const removeFromCart = (productId) => {
    setItems((currentItems) =>
      currentItems.filter((item) => item.productId !== productId)
    );
  };

  const clearCart = () => setItems([]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        isCartReady,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
