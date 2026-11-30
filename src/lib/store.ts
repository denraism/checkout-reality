"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";
import type { CartLine, NeedTag } from "@/lib/types";
import { getProduct } from "@/lib/data/products";
import { defaultSettings, type PayMethod, type SimSettings } from "@/lib/finance/scenarios";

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
  setTag: (id: string, tag: NeedTag | undefined) => void;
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
      setTag: (id, tag) => set((s) => ({ lines: s.lines.map((l) => (l.productId === id ? { ...l, tag } : l)) })),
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

// ───────────────────────────── Simulation (virtual money only)

/** Every visitor starts with this much virtual money. No real income or spending is ever asked for. */
export const DEFAULT_BUDGET = 1_000_000;
export const BUDGET_MIN = 10_000;
export const BUDGET_MAX = 1_000_000_000;

export interface Wallet {
  /** Virtual money left right now. Cash checkouts and money paid today reduce it. */
  balance: number;
  /** The amount the visitor last set with "Atur Budget". */
  budget: number;
  /** Future virtual bills from installment, paylater and loan checkouts. */
  debt: number;
}

export interface CheckoutSnapshot {
  at: number;
  lines: CartLine[];
  total: number;
  method: PayMethod;
  settings: SimSettings;
  /** Virtual balance before this checkout. */
  budgetBefore: number;
  /** Virtual balance right after this checkout (before = after when nothing is paid today). */
  balanceAfter: number;
  /** ms between first add-to-cart and checkout, a rough impulse signal */
  browseMs: number;
}

const defaultWallet: Wallet = { balance: DEFAULT_BUDGET, budget: DEFAULT_BUDGET, debt: 0 };

interface SimState {
  settings: SimSettings;
  method: PayMethod;
  last: CheckoutSnapshot | null;
  wallet: Wallet;
  setSettings: (s: SimSettings) => void;
  setMethod: (m: PayMethod) => void;
  setBudget: (amount: number) => void;
  /** Records a finished checkout and moves the virtual money. */
  commit: (snap: CheckoutSnapshot, paidToday: number, futurePayments: number) => void;
  tagLastLine: (productId: string, tag: NeedTag | undefined) => void;
  /** Answers to "Cek realita" questions, keyed "<productId|cart>::<insightId>". */
  reflections: Record<string, (0 | 1 | null)[]>;
  setReflection: (key: string, answers: (0 | 1 | null)[]) => void;
  resetSim: () => void;
}

export const useSim = create<SimState>()(
  persist(
    (set) => ({
      settings: defaultSettings,
      method: "cash",
      last: null,
      wallet: defaultWallet,
      reflections: {},
      setReflection: (key, answers) => set((s) => ({ reflections: { ...s.reflections, [key]: answers } })),
      setSettings: (settings) => set({ settings }),
      setMethod: (method) => set({ method }),
      setBudget: (amount) =>
        set((s) => {
          const v = Math.round(Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, amount)));
          return { wallet: { ...s.wallet, balance: v, budget: v } };
        }),
      commit: (last, paidToday, futurePayments) =>
        set((s) => ({
          last,
          wallet: {
            ...s.wallet,
            balance: Math.max(0, s.wallet.balance - paidToday),
            debt: s.wallet.debt + Math.max(0, futurePayments),
          },
        })),
      tagLastLine: (productId, tag) =>
        set((s) =>
          s.last ? { last: { ...s.last, lines: s.last.lines.map((l) => (l.productId === productId ? { ...l, tag } : l)) } } : s,
        ),
      resetSim: () => set({ last: null, settings: defaultSettings, method: "cash", wallet: defaultWallet, reflections: {} }),
    }),
    {
      name: "mtc-sim",
      version: 3,
      storage: safeStorage,
      skipHydration: true,
      partialize: (s) => ({ settings: s.settings, method: s.method, last: s.last, wallet: s.wallet, reflections: s.reflections }),
      // v1 stored a personal income profile. Drop it and any report built on it.
      migrate: (persisted, version) => {
        const old = (persisted ?? {}) as Partial<SimState> & { profile?: unknown };
        if (version < 2) {
          return { settings: defaultSettings, method: "cash", last: null, wallet: defaultWallet, reflections: {} };
        }
        // v3 dropped the loan method and the free-form rate sliders: keep money, reset payment settings.
        if (version < 3) {
          const method = (old.method as string) === "loan" ? "installment" : (old.method ?? "cash");
          return { ...old, settings: defaultSettings, method, last: null, reflections: old.reflections ?? {} } as SimState;
        }
        return old as SimState;
      },
    },
  ),
);

/** Clears cart, report, virtual bills and budget. Accounts and identity cards are kept. */
export function resetSimulation() {
  useCart.getState().clear();
  useSim.getState().resetSim();
}

// ───────────────────────────── Budget dialog (UI only, not persisted)

export const useBudgetDialog = create<{ open: boolean; setOpen: (v: boolean) => void }>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

/** Live budget numbers: balance, cart total, and what is left if the cart were paid in cash. */
export function useBudget() {
  const ready = useHydrated();
  const wallet = useSim((s) => s.wallet);
  const lines = useCart((s) => s.lines);
  const cartTotal = cartTotals(lines).total;
  return {
    ready,
    balance: wallet.balance,
    budget: wallet.budget,
    debt: wallet.debt,
    cartTotal,
    remaining: wallet.balance - cartTotal,
    over: cartTotal > wallet.balance,
  };
}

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
