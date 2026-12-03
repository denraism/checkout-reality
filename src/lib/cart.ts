import type { CartLine, Product } from "@/lib/types";
import { getProduct } from "@/lib/data/products";

/**
 * Cart rules: pure functions, no UI and no storage. The store and the pages only call these.
 * Prices always come from the product catalog, never from the cart line itself.
 */

export const MAX_QTY = 20;

/** Whole number between 1 and MAX_QTY, or null when the input is not a usable quantity. */
export function clampQty(qty: unknown): number | null {
  if (typeof qty !== "number" || !Number.isFinite(qty)) return null;
  const q = Math.round(qty);
  return q < 1 ? null : Math.min(MAX_QTY, q);
}

export const canBuy = (p: Product | undefined): p is Product => !!p && p.availability !== "out_of_stock";

/** Adds `qty` of a product, merging with an existing line. Unknown or sold-out products are ignored. */
export function addLine(lines: CartLine[], id: string, qty: number, now: number): CartLine[] {
  const q = clampQty(qty);
  if (q === null || !canBuy(getProduct(id))) return lines;
  const existing = lines.find((l) => l.productId === id);
  if (existing) return lines.map((l) => (l.productId === id ? { ...l, qty: Math.min(MAX_QTY, l.qty + q) } : l));
  return [...lines, { productId: id, qty: q, addedAt: now }];
}

/** Sets a line's quantity. Zero or less removes the line; anything that is not a number changes nothing. */
export function setLineQty(lines: CartLine[], id: string, qty: number): CartLine[] {
  if (typeof qty !== "number" || Number.isNaN(qty)) return lines;
  if (qty < 1) return lines.filter((l) => l.productId !== id);
  const q = clampQty(qty)!;
  return lines.map((l) => (l.productId === id ? { ...l, qty: q } : l));
}

export const removeLine = (lines: CartLine[], id: string): CartLine[] => lines.filter((l) => l.productId !== id);

/** Cleans saved lines: drops unknown products and duplicates, repairs quantities. */
export function sanitizeLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: CartLine[] = [];
  for (const l of raw as Partial<CartLine>[]) {
    const id = typeof l?.productId === "string" ? l.productId : "";
    const qty = clampQty(l?.qty);
    if (!id || seen.has(id) || qty === null || !getProduct(id)) continue;
    seen.add(id);
    out.push({ productId: id, qty, addedAt: typeof l.addedAt === "number" && Number.isFinite(l.addedAt) ? l.addedAt : 0 });
  }
  return out;
}

export interface CartItem {
  productId: string;
  qty: number;
  product: Product;
  subtotal: number;
}

/** Items with their subtotal, the grand total and the item count, from catalog prices. */
export function cartTotals(lines: CartLine[]): { items: CartItem[]; total: number; count: number } {
  let total = 0;
  let count = 0;
  const items: CartItem[] = [];
  for (const l of lines) {
    const product = getProduct(l.productId);
    if (!product) continue;
    const subtotal = product.price * l.qty;
    total += subtotal;
    count += l.qty;
    items.push({ productId: l.productId, qty: l.qty, product, subtotal });
  }
  return { items, total, count };
}
