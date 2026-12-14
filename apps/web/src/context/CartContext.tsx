'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { ProductCustomFieldDTO } from '@miyxmoto/shared';

export interface CartItem {
  id: string; // productId + variationId
  productId: string;
  productSlug: string;
  productName: string;
  productImage: string | null;
  variationId: string;
  variationName: string;
  unitPriceCentavos: number;
  quantity: number;
  fieldValues: Record<string, string>;
  customFields: ProductCustomFieldDTO[];
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  totalCentavos: number;
  addItem: (item: Omit<CartItem, 'id'>) => void;
  updateQuantity: (id: string, quantity: number) => void;
  updateFieldValues: (id: string, fieldValues: Record<string, string>) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'miyxmoto_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setItems(JSON.parse(saved));
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items]);

  const addItem = (incoming: Omit<CartItem, 'id'>) => {
    const id = `${incoming.productId}::${incoming.variationId}`;
    setItems((prev) => {
      const existing = prev.find((i) => i.id === id);
      if (existing) {
        return prev.map((i) =>
          i.id === id
            ? {
                ...i,
                quantity: i.quantity + incoming.quantity,
                fieldValues: { ...i.fieldValues, ...incoming.fieldValues },
                customFields: incoming.customFields,
              }
            : i,
        );
      }
      return [...prev, { ...incoming, id }];
    });
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(id);
      return;
    }
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, quantity } : i)));
  };

  const updateFieldValues = (id: string, fieldValues: Record<string, string>) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, fieldValues } : i)),
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => setItems([]);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalCentavos = items.reduce(
    (sum, i) => sum + i.unitPriceCentavos * i.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        totalCentavos,
        addItem,
        updateQuantity,
        updateFieldValues,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
