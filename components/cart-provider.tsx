"use client";

import { useEffect } from "react";
import { importGuestCart, useCart } from "@/components/cart-store";

export function CartProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let active = true;
    void (async () => {
      await useCart.persist.rehydrate();
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin" });
        const data = await response.json();
        if (!active) return;
        if (data?.user) {
          const items = useCart.getState().items;
          if (items.length) {
            await importGuestCart();
            useCart.getState().setReady();
          }
          else await useCart.getState().refreshAccount();
        } else {
          useCart.getState().setGuest();
          useCart.getState().setReady();
        }
      } catch {
        if (!active) return;
        useCart.getState().setGuest();
        useCart.getState().setReady();
      }
    })();
    return () => { active = false; };
  }, []);

  return children;
}
