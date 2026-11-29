"use client";

import Link from "next/link";
import type { CategoryId } from "@/lib/types";
import { categories, categoryCover } from "@/lib/data/catalog";
import { getProduct, products } from "@/lib/data/products";
import { ProductImage, cx } from "./ui";

const counts = products.reduce<Record<string, number>>((acc, p) => {
  acc[p.category] = (acc[p.category] ?? 0) + 1;
  return acc;
}, {});

/** Landing page grid: one real product photo per category. */
export function CategoryGrid() {
  return (
    <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 lg:gap-x-5">
      {categories.map((c) => {
        const p = getProduct(categoryCover[c.id])!;
        return (
          <li key={c.id}>
            <Link href={`/marketplace?kategori=${c.id}`} className="group block">
              <ProductImage product={p} size="sm" className="aspect-square w-full rounded-[var(--radius-panel)] [&_img]:group-hover:scale-[1.04]" />
              <p className="mt-2.5 text-[13.5px] font-semibold leading-tight">{c.short}</p>
              <p className="num text-[11.5px] text-muted">{counts[c.id]} produk</p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Marketplace quick filter: a horizontal rail of small category tiles. */
export function CategoryRail({ active, onSelect }: { active: CategoryId[]; onSelect: (id: CategoryId) => void }) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="Pilih kategori">
      {categories.map((c) => {
        const p = getProduct(categoryCover[c.id])!;
        const on = active.includes(c.id);
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelect(c.id)}
            aria-pressed={on}
            className="group w-[76px] shrink-0 text-left"
          >
            <ProductImage
              product={p}
              size="sm"
              className={cx(
                "aspect-square w-full rounded-[var(--radius-panel)] transition-shadow [&_p]:hidden",
                on ? "shadow-[0_0_0_2px_var(--color-ink)]" : "group-hover:shadow-[0_0_0_1px_var(--color-line-strong)]",
              )}
            />
            <span className={cx("mt-1.5 block truncate text-[12px]", on ? "font-semibold text-ink" : "text-muted")}>{c.short}</span>
          </button>
        );
      })}
    </div>
  );
}
