import { createContext, useContext, useState, ReactNode } from "react";
import { type Product } from "@/lib/supabase";

export interface CartItem {
  product: Product;
  cantidad: number;
  urgencia: "normal" | "express" | "urgente";
  nota?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product, cantidad: number, urgencia: "normal" | "express" | "urgente", nota?: string) => void;
  removeItem: (productId: number) => void;
  updateItem: (productId: number, cantidad: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getSubtotal: () => number;
  getShippingCost: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = (
    product: Product,
    cantidad: number,
    urgencia: "normal" | "express" | "urgente",
    nota?: string
  ) => {
    setItems((prev) => {
      const existingItem = prev.find((item) => item.product.id === product.id);

      if (existingItem) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, cantidad: item.cantidad + cantidad }
            : item
        );
      }

      return [...prev, { product, cantidad, urgencia, nota }];
    });
  };

  const removeItem = (productId: number) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateItem = (productId: number, cantidad: number) => {
    if (cantidad <= 0) {
      removeItem(productId);
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, cantidad } : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const getSubtotal = () => {
    return items.reduce((total, item) => {
      return total + (item.product.precio || 0) * item.cantidad;
    }, 0);
  };

  const getUrgenciaMultiplier = (urgencia: string): number => {
    switch (urgencia) {
      case "express":
        return 1.2; // +20%
      case "urgente":
        return 1.5; // +50%
      default:
        return 1; // normal
    }
  };

  const getShippingCost = () => {
    // Costo base de envío
    const baseShipping = 75;
    const subtotal = getSubtotal();

    if (subtotal === 0) return 0;

    // Descuento por monto grande
    if (subtotal > 5000) return baseShipping * 0.8; // 20% descuento
    if (subtotal > 3000) return baseShipping * 0.9; // 10% descuento

    return baseShipping;
  };

  const getTotal = () => {
    const subtotal = getSubtotal();
    const shipping = getShippingCost();

    // Aplicar multiplicadores por urgencia
    const urgencyMultiplier =
      items.length > 0
        ? items.reduce((max, item) => Math.max(max, getUrgenciaMultiplier(item.urgencia)), 1)
        : 1;

    return (subtotal + shipping) * urgencyMultiplier;
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateItem,
        clearCart,
        getTotal,
        getSubtotal,
        getShippingCost,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
