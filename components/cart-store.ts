"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type CartItem = {
  kind: "PRODUCT" | "TICKET";
  id: string;
  slug: string;
  title: string;
  image: string;
  unitPrice: number;
  quantity: number;
  size?: string;
  color?: string;
  lineId?: string;
  availableStock?: number;
  unavailable?: boolean;
};

type CartSource = "guest" | "account";
type Store = {
  items: CartItem[];
  source: CartSource;
  ready: boolean;
  authPending: boolean;
  error: string;
  add: (item: CartItem) => Promise<boolean>;
  remove: (id: string, kind: CartItem["kind"], size?: string, color?: string) => Promise<void>;
  quantity: (id: string, kind: CartItem["kind"], size: string | undefined, color: string | undefined, quantity: number) => Promise<void>;
  clear: () => void;
  setAccount: (items: CartItem[]) => void;
  setGuest: () => void;
  setReady: () => void;
  setError: (error: string) => void;
  refreshAccount: () => Promise<void>;
};

const STORAGE_KEY = "karma-cart-v2";
const MIGRATION_KEY = "karma-cart-migration-v1";
let databaseCartActive = false;
const guestOnlyStorage = createJSONStorage(() => ({
  getItem: (name: string) => window.localStorage.getItem(name),
  setItem: (name: string, value: string) => {
    if (databaseCartActive) window.localStorage.removeItem(name);
    else window.localStorage.setItem(name, value);
  },
  removeItem: (name: string) => window.localStorage.removeItem(name)
}));

function updateLocal(items: CartItem[], added: CartItem) {
  const index = items.findIndex(item => item.id === added.id && item.kind === added.kind && item.size === added.size && item.color === added.color);
  if (index < 0) return [...items, added];
  return items.map((item, i) => i === index ? { ...item, quantity: Math.min(10, item.quantity + added.quantity) } : item);
}

function localKey() {
  if (typeof window === "undefined") return "";
  let key = window.localStorage.getItem(MIGRATION_KEY);
  if (!key) {
    key = window.crypto.randomUUID();
    window.localStorage.setItem(MIGRATION_KEY, key);
  }
  return key;
}

export async function importGuestCart(): Promise<boolean> {
  const state = useCart.getState();
  useCart.setState({ authPending: true, error: "" });
  try {
    const response = await fetch("/api/cart/import", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        migrationId: localKey(),
        items: state.items.map(({ kind, id, quantity, size, color }) => ({ kind, id, quantity, size, color }))
      })
    });
    const data = await response.json();
    if (!response.ok) {
      state.setError(data.error || "Could not move your cart. Please retry.");
      state.setReady();
      return false;
    }
    state.setAccount(data.items || []);
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(MIGRATION_KEY);
    state.setReady();
    return true;
  } catch {
    state.setError("Could not move your cart. Your cart is still saved in this browser; please retry.");
    state.setReady();
    return false;
  }
}

export const useCart = create<Store>()(persist((set, get) => ({
  items: [],
  source: "guest",
  ready: false,
  authPending: false,
  error: "",

  add: async item => {
    if (!get().ready) {
      set({ error: "Loading your cart. Please try again in a moment." });
      return false;
    }
    if (get().source === "guest") {
      if (get().authPending) {
        set({ error: "Finish moving your cart into your account before changing it." });
        return false;
      }
      set(state => ({ items: updateLocal(state.items, item), error: "" }));
      return true;
    }
    try {
      const response = await fetch("/api/cart/items", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: item.kind, id: item.id, quantity: item.quantity, size: item.size, color: item.color })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not add this item.");
      set({ items: data.items, error: "" });
      return true;
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Could not add this item." });
      return false;
    }
  },

  remove: async (id, kind, size, color) => {
    if (!get().ready) return;
    const line = get().items.find(item => item.id === id && item.kind === kind && item.size === size && item.color === color);
    if (!line) return;
    if (get().source === "guest") {
      if (get().authPending) {
        set({ error: "Finish moving your cart into your account before changing it." });
        return;
      }
      set(state => ({ items: state.items.filter(item => item !== line), error: "" }));
      return;
    }
    try {
      const response = await fetch("/api/cart/items", {
        method: "DELETE", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lineId: line.lineId })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not remove this item.");
      set({ items: data.items, error: "" });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Could not remove this item." });
    }
  },

  quantity: async (id, kind, size, color, quantity) => {
    if (!get().ready) return;
    const line = get().items.find(item => item.id === id && item.kind === kind && item.size === size && item.color === color);
    if (!line) return;
    const value = Math.max(1, Math.min(10, quantity));
    if (get().source === "guest") {
      if (get().authPending) {
        set({ error: "Finish moving your cart into your account before changing it." });
        return;
      }
      set(state => ({ items: state.items.map(item => item === line ? { ...item, quantity: value } : item), error: "" }));
      return;
    }
    try {
      const response = await fetch("/api/cart/items", {
        method: "PATCH", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lineId: line.lineId, quantity: value })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update this quantity.");
      set({ items: data.items, error: "" });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Could not update this quantity." });
    }
  },

  clear: () => {
    if (get().source === "guest") set({ items: [] });
  },
  setAccount: items => {
    databaseCartActive = true;
    set({ items, source: "account", authPending: false, error: "" });
  },
  setGuest: () => {
    databaseCartActive = false;
    set(state => state.source === "account"
      ? { source: "guest", items: [], authPending: false, error: "" }
      : { source: "guest", authPending: false, error: "" });
  },
  setReady: () => set({ ready: true }),
  setError: error => set({ error }),
  refreshAccount: async () => {
    try {
      const response = await fetch("/api/cart", { cache: "no-store", credentials: "same-origin" });
      if (!response.ok) throw new Error("Could not load your saved cart.");
      const data = await response.json();
      if (get().source === "guest" && get().items.length) {
        await importGuestCart();
        return;
      }
      databaseCartActive = true;
      set({ items: data.items || [], source: "account", authPending: false, error: "", ready: true });
    } catch (error) {
      set({ authPending: true, error: error instanceof Error ? error.message : "Could not load your saved cart.", ready: true });
    }
  }
}), {
  name: STORAGE_KEY,
  storage: guestOnlyStorage,
  partialize: state => ({ items: state.source === "guest" ? state.items : [] }) as Store
}));

export function getMigrationKey() {
  return localKey();
}
