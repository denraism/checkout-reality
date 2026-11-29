"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";
import type { CartLine } from "@/lib/types";
import { getProduct } from "@/lib/data/products";
import { defaultSettings, type SimSettings } from "@/lib/finance/scenarios";
import type { Method } from "@/lib/finance/calc";

/** localStorage can throw (private mode, blocked storage). Fall back to memory silently. */
const memory = new Map<string, string>();
const safeStorage = createJSONStorage(() => ({
  getItem: (k: string) => {
    try {
      return window.localStorage.getItem(k);
    } catch {
      return memory.get(k) ?? null;
    }
  },
  setItem: (k: string, v: string) => {
    try {
      window.localStorage.setItem(k, v);
    } catch {
      memory.set(k, v);
    }
  },
  removeItem: (k: string) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      memory.delete(k);
    }
  },
}));

// ───────────────────────────── Cart

interface CartState {
  lines: CartLine[];
  lastAdded: { id: string; at: number } | null;
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  replaceAll: (lines: CartLine[]) => void;
}

export const MAX_QTY = 20;

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      lastAdded: null,
      add: (id, qty = 1) =>
        set((s) => {
          const product = getProduct(id);
          if (!product || product.availability === "out_of_stock") return s;
          const existing = s.lines.find((l) => l.productId === id);
          const lines = existing
            ? s.lines.map((l) => (l.productId === id ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l))
            : [...s.lines, { productId: id, qty: Math.min(MAX_QTY, Math.max(1, qty)), addedAt: Date.now() }];
          return { lines, lastAdded: { id, at: Date.now() } };
        }),
      setQty: (id, qty) =>
        set((s) => ({
          lines:
            qty <= 0
              ? s.lines.filter((l) => l.productId !== id)
              : s.lines.map((l) => (l.productId === id ? { ...l, qty: Math.min(MAX_QTY, Math.round(qty)) } : l)),
        })),
      remove: (id) => set((s) => ({ lines: s.lines.filter((l) => l.productId !== id) })),
      clear: () => set({ lines: [], lastAdded: null }),
      replaceAll: (lines) => set({ lines }),
    }),
    {
      name: "mtc-cart",
      storage: safeStorage,
      skipHydration: true,
      partialize: (s) => ({ lines: s.lines }),
    },
  ),
);

export function cartTotals(lines: CartLine[]) {
  let total = 0;
  let count = 0;
  const items = lines
    .map((l) => {
      const product = getProduct(l.productId);
      if (!product) return null;
      const subtotal = product.price * l.qty;
      total += subtotal;
      count += l.qty;
      return { ...l, product, subtotal };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
  return { items, total, count };
}

// ───────────────────────────── Accounts (fictional, local only)

export interface Account {
  username: string;
  email: string;
  passHash: string;
  createdAt: number;
}

export interface IdentityCard {
  displayName: string;
  nickname: string;
  avatar: number;
  title: string;
  memberNo: string;
}

interface AccountState {
  accounts: Account[];
  session: string | null;
  cards: Record<string, IdentityCard>;
  register: (a: Account) => void;
  login: (username: string) => void;
  logout: () => void;
  saveCard: (username: string, card: IdentityCard) => void;
}

export const useAccount = create<AccountState>()(
  persist(
    (set) => ({
      accounts: [],
      session: null,
      cards: {},
      register: (a) => set((s) => ({ accounts: [...s.accounts.filter((x) => x.username !== a.username), a], session: a.username })),
      login: (username) => set({ session: username }),
      logout: () => set({ session: null }),
      saveCard: (username, card) => set((s) => ({ cards: { ...s.cards, [username]: card } })),
    }),
    { name: "mtc-account", storage: safeStorage, skipHydration: true },
  ),
);

/** SHA-256 hex. The demo never stores a password in plain text, even locally. */
export async function hashPassword(username: string, password: string): Promise<string> {
  const data = new TextEncoder().encode(`mtc:${username.toLowerCase()}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ───────────────────────────── Simulation

export interface FinanceProfile {
  income: number;
  obligations: number;
  budget: number;
  preset: string;
}

export interface CheckoutSnapshot {
  at: number;
  lines: CartLine[];
  total: number;
  method: Method;
  settings: SimSettings;
  profile: FinanceProfile;
  /** ms between first add-to-cart and checkout, a rough impulse signal */
  browseMs: number;
}

interface SimState {
  profile: FinanceProfile | null;
  settings: SimSettings;
  method: Method;
  last: CheckoutSnapshot | null;
  setProfile: (p: FinanceProfile) => void;
  setSettings: (s: SimSettings) => void;
  setMethod: (m: Method) => void;
  commit: (snap: CheckoutSnapshot) => void;
  resetSim: () => void;
}

export const useSim = create<SimState>()(
  persist(
    (set) => ({
      profile: null,
      settings: defaultSettings,
      method: "installment",
      last: null,
      setProfile: (profile) => set({ profile }),
      setSettings: (settings) => set({ settings }),
      setMethod: (method) => set({ method }),
      commit: (last) => set({ last }),
      resetSim: () => set({ last: null, settings: defaultSettings, method: "installment" }),
    }),
    { name: "mtc-sim", storage: safeStorage, skipHydration: true },
  ),
);

// ───────────────────────────── Hydration

let hydrated = false;
const listeners = new Set<() => void>();

export function hydrateStores() {
  if (hydrated || typeof window === "undefined") return;
  Promise.all([useCart.persist.rehydrate(), useAccount.persist.rehydrate(), useSim.persist.rehydrate()]).then(() => {
    hydrated = true;
    listeners.forEach((l) => l());
  });
}

function subscribeHydration(cb: () => void) {
  listeners.add(cb);
  hydrateStores();
  return () => {
    listeners.delete(cb);
  };
}

/**
 * False on the server and during hydration (so the first client render matches the server HTML),
 * true once saved state is loaded. Client-side navigations get `true` immediately.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribeHydration,
    () => hydrated,
    () => false,
  );
}
