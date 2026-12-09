import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getCartTotals } from '../utils/cartUtils.js';

const CartContext = createContext(null);
const STORAGE_KEY = 'dashora-cart-v1';

function readCart() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error('Saved cart is not a list');
    return parsed.filter((item) => item?.id && Number.isInteger(item.quantity) && item.quantity > 0);
  } catch (error) {
    console.error('Unable to restore the saved cart:', error);
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product) => {
    setItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...current, { ...product, unit: product.quantity, quantity: 1 }];
    });
  }, []);

  const changeQuantity = useCallback((id, change) => {
    setItems((current) =>
      current
        .map((item) =>
          item.id === id ? { ...item, quantity: Math.max(0, item.quantity + change) } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const removeItem = useCallback((id) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const totals = getCartTotals(items);
  const value = useMemo(
    () => ({ items, itemCount, totals, addItem, changeQuantity, removeItem, clearCart }),
    [items, itemCount, totals, addItem, changeQuantity, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
}
