"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";
import type { CartLine } from "@/lib/types";
import { addLine, cartTotals, removeLine, sanitizeLines, setLineQty } from "@/lib/cart";
import { defaultSettings, isPayMethod, sanitizeSettings, type PayMethod, type SimSettings } from "@/lib/finance/scenarios";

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

// ───────────────────────────── Cart (rules live in @/lib/cart)

interface CartState {
  lines: CartLine[];
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  /** Puts saved lines back in the cart, e.g. to retry the last simulation with another method. */
  restore: (lines: CartLine[]) => void;
}

export { MAX_QTY, cartTotals } from "@/lib/cart";

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (id, qty = 1) => set((s) => ({ lines: addLine(s.lines, id, qty, Date.now()) })),
      setQty: (id, qty) => set((s) => ({ lines: setLineQty(s.lines, id, qty) })),
      remove: (id) => set((s) => ({ lines: removeLine(s.lines, id) })),
      clear: () => set({ lines: [] }),
      restore: (lines) => set({ lines: sanitizeLines(lines) }),
    }),
    {
      name: "mtc-cart",
      storage: safeStorage,
      skipHydration: true,
      partialize: (s) => ({ lines: s.lines }),
      merge: (persisted, current) => ({ ...current, lines: sanitizeLines((persisted as { lines?: unknown } | undefined)?.lines) }),
    },
  ),
);

// ───────────────────────────── Payment simulation (nothing is ever charged)

export interface CheckoutSnapshot {
  at: number;
  lines: CartLine[];
  total: number;
  method: PayMethod;
  settings: SimSettings;
}

interface SimState {
  settings: SimSettings;
  method: PayMethod;
  last: CheckoutSnapshot | null;
  setSettings: (s: SimSettings) => void;
  setMethod: (m: PayMethod) => void;
  /** Records the confirmed simulation for the result page. */
  commit: (snap: CheckoutSnapshot) => void;
  resetSim: () => void;
}

/** A saved result is shown only if it still makes sense: known products, a valid method and settings. */
function sanitizeSnapshot(raw: unknown): CheckoutSnapshot | null {
  const r = raw as Partial<CheckoutSnapshot> | null | undefined;
  if (!r || typeof r.at !== "number" || !Number.isFinite(r.at) || !isPayMethod(r.method)) return null;
  const lines = sanitizeLines(r.lines);
  if (lines.length === 0) return null;
  return { at: r.at, lines, total: cartTotals(lines).total, method: r.method, settings: sanitizeSettings(r.settings) };
}

export const useSim = create<SimState>()(
  persist(
    (set) => ({
      settings: defaultSettings,
      method: "cash",
      last: null,
      setSettings: (settings) => set({ settings: sanitizeSettings(settings) }),
      setMethod: (method) => set({ method: isPayMethod(method) ? method : "cash" }),
      commit: (last) => set({ last }),
      resetSim: () => set({ last: null, settings: defaultSettings, method: "cash" }),
    }),
    {
      name: "mtc-sim",
      version: 5,
      storage: safeStorage,
      skipHydration: true,
      partialize: (s) => ({ settings: s.settings, method: s.method, last: s.last }),
      // v4 replaced the virtual budget and the interest on/off switch with tenor, rate and fee options.
      // v5 turned the fixed rate and fee options into sliders with new defaults (1% and 2%).
      // Older saved state keeps the chosen method and tenor; rate and fee start from the new defaults.
      migrate: (persisted, version) => {
        const old = (persisted ?? {}) as { settings?: SimSettings; method?: unknown; last?: unknown };
        if (version < 4) {
          return { settings: sanitizeSettings(old.settings), method: isPayMethod(old.method) ? old.method : "cash", last: null } as SimState;
        }
        if (version < 5) {
          const settings = sanitizeSettings({ installment: { months: old.settings?.installment?.months } });
          return { ...old, settings } as SimState;
        }
        return old as SimState;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SimState>;
        return {
          ...current,
          settings: sanitizeSettings(p.settings),
          method: isPayMethod(p.method) ? p.method : current.method,
          last: sanitizeSnapshot(p.last),
        };
      },
    },
  ),
);

/** Clears the cart and the last simulation result. */
export function resetSimulation() {
  useCart.getState().clear();
  useSim.getState().resetSim();
}

// ───────────────────────────── Hydration

let hydrated = false;
const listeners = new Set<() => void>();

export function hydrateStores() {
  if (hydrated || typeof window === "undefined") return;
  // Earlier versions kept optional local accounts. The feature is gone, so remove what it left behind.
  try {
    window.localStorage.removeItem("mtc-account");
  } catch {
    /* storage blocked: nothing to remove */
  }
  Promise.all([useCart.persist.rehydrate(), useSim.persist.rehydrate()]).then(() => {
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
