import { describe, expect, it } from "vitest";
import { products } from "@/lib/data/products";
import { MAX_QTY, addLine, cartTotals, clampQty, removeLine, sanitizeLines, setLineQty } from "./cart";

const buyable = products.filter((p) => p.availability !== "out_of_stock");
const [a, b] = buyable;
const soldOut = products.find((p) => p.availability === "out_of_stock");

describe("cart rules", () => {
  it("adds, merges and caps quantities", () => {
    let lines = addLine([], a.productId, 1, 1);
    lines = addLine(lines, a.productId, 2, 2);
    lines = addLine(lines, b.productId, 1, 3);
    expect(lines.map((l) => [l.productId, l.qty])).toEqual([
      [a.productId, 3],
      [b.productId, 1],
    ]);
    expect(addLine(lines, a.productId, 999, 4)[0].qty).toBe(MAX_QTY);
  });

  it("ignores unknown products, sold-out products and bad quantities", () => {
    expect(addLine([], "does-not-exist", 1, 1)).toEqual([]);
    if (soldOut) expect(addLine([], soldOut.productId, 1, 1)).toEqual([]);
    expect(addLine([], a.productId, Number.NaN, 1)).toEqual([]);
    expect(addLine([], a.productId, 0, 1)).toEqual([]);
  });

  it("increases, decreases and removes", () => {
    const lines = addLine([], a.productId, 2, 1);
    expect(setLineQty(lines, a.productId, 3)[0].qty).toBe(3);
    expect(setLineQty(lines, a.productId, 1)[0].qty).toBe(1);
    expect(setLineQty(lines, a.productId, 0)).toEqual([]);
    expect(setLineQty(lines, a.productId, Number.NaN)).toBe(lines);
    expect(removeLine(lines, a.productId)).toEqual([]);
  });

  it("totals from catalog prices", () => {
    const lines = addLine(addLine([], a.productId, 2, 1), b.productId, 1, 2);
    const t = cartTotals(lines);
    expect(t.total).toBe(a.price * 2 + b.price);
    expect(t.count).toBe(3);
    expect(t.items.map((i) => i.subtotal)).toEqual([a.price * 2, b.price]);
    expect(cartTotals([]).total).toBe(0);
  });

  it("repairs saved lines", () => {
    const repaired = sanitizeLines([
      { productId: a.productId, qty: 2.4, addedAt: 5 },
      { productId: a.productId, qty: 1, addedAt: 6 },
      { productId: "gone", qty: 1, addedAt: 7 },
      { productId: b.productId, qty: -3, addedAt: 8 },
      { productId: b.productId, qty: 500 },
      null,
    ]);
    expect(repaired).toEqual([
      { productId: a.productId, qty: 2, addedAt: 5 },
      { productId: b.productId, qty: MAX_QTY, addedAt: 0 },
    ]);
    expect(sanitizeLines("nope")).toEqual([]);
    expect(clampQty("3")).toBeNull();
  });
});
