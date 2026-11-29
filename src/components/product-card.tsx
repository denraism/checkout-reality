"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import type { Product } from "@/lib/types";
import { useCart } from "@/lib/store";
import { categoryById } from "@/lib/data/catalog";
import { formatIDR } from "@/lib/finance/format";
import { BadgeChip, Price, ProductImage, cx } from "./ui";

export function AddButton({
  product,
  qty = 1,
  className,
  size = "sm",
  label = "Tambah",
  compact,
}: {
  product: Product;
  qty?: number;
  className?: string;
  size?: "sm" | "lg";
  label?: string;
  /** Icon-only below the sm breakpoint, for tight product grids. */
  compact?: boolean;
}) {
  const add = useCart((s) => s.add);
  const [done, setDone] = useState(false);
  const soldOut = product.availability === "out_of_stock";
  const preorder = product.availability === "preorder";
  return (
    <button
      type="button"
      disabled={soldOut}
      onClick={() => {
        add(product.productId, qty);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      aria-label={soldOut ? `${product.productName} stok habis` : `Tambah ${product.productName} ke keranjang`}
      className={cx(
        "relative inline-flex items-center justify-center gap-1.5 overflow-hidden rounded-[var(--radius-control)] font-semibold transition-colors disabled:cursor-not-allowed",
        size === "lg" ? "h-12 px-6 text-[15px]" : compact ? "h-9 w-9 shrink-0 text-[13px] sm:w-auto sm:px-3" : "h-9 px-3 text-[13px]",
        soldOut
          ? "border border-line bg-plate text-muted"
          : done
            ? "bg-success text-white"
            : "bg-ink text-white hover:bg-black",
        className,
      )}
    >
      <motion.span
        key={done ? "done" : "idle"}
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="inline-flex items-center gap-1.5"
      >
        {soldOut ? (
          compact ? (
            <span className="px-2 text-[11px] sm:px-0 sm:text-[13px]">Habis</span>
          ) : (
            "Stok habis"
          )
        ) : done ? (
          <>
            <Check className="h-4 w-4" /> <span className={cx(compact && "sr-only sm:not-sr-only")}>Masuk</span>
          </>
        ) : (
          <>
            <Plus className="h-4 w-4" />{" "}
            <span className={cx(compact && "sr-only sm:not-sr-only")}>{preorder ? (compact ? "Pre-order" : "Pre-order (simulasi)") : label}</span>
          </>
        )}
      </motion.span>
    </button>
  );
}

export function ProductCard({
  product,
  className,
  large,
  priority,
}: {
  product: Product;
  className?: string;
  large?: boolean;
  priority?: boolean;
}) {
  const cat = categoryById.get(product.category);
  return (
    <article className={cx("group flex flex-col", className)}>
      <Link
        href={`/produk/${product.productId}`}
        className="relative block overflow-hidden rounded-[var(--radius-frame)]"
        aria-label={`Lihat detail ${product.brand} ${product.productName}`}
      >
        <ProductImage
          product={product}
          priority={priority}
          size={large ? "lg" : "md"}
          className={cx("w-full [&_img]:group-hover:scale-[1.035]", large ? "aspect-[4/3.6]" : "aspect-[4/5]")}
        />
        {product.badges[0] ? <BadgeChip badge={product.badges[0]} className="absolute left-3 top-3" /> : null}
        {product.availability === "out_of_stock" || product.availability === "preorder" ? (
          <span className="absolute bottom-3 left-3 rounded-[4px] bg-surface/95 px-2 py-1 text-[11px] font-semibold text-ink">
            {product.availability === "out_of_stock" ? "Stok habis" : "Belum rilis"}
          </span>
        ) : null}
      </Link>
      <div className="flex flex-1 flex-col pt-3.5">
        <div className="flex items-baseline justify-between gap-3 text-[12px] text-muted">
          <span className="font-semibold text-ink/80">{product.brand}</span>
          <span>{cat?.short}</span>
        </div>
        <Link href={`/produk/${product.productId}`} className="mt-1 block">
          <h3 className={cx("font-display font-bold leading-[1.15] tracking-[-0.02em]", large ? "text-2xl" : "text-[15.5px]")}>
            {product.productName}
            <span className="font-medium text-muted"> · {product.variant}</span>
          </h3>
        </Link>
        <p className={cx("mt-1.5 text-muted", large ? "text-[15px]" : "line-clamp-2 text-[13px] leading-snug")}>
          {product.sarcasticDescription}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <div className="min-w-0">
            <Price value={product.price} className={cx("block font-medium", large ? "text-lg" : "text-[14px]")} />
            {product.priceMax ? (
              <span className="num block text-[11.5px] text-muted">s/d {formatIDR(product.priceMax)}</span>
            ) : product.promoPrice ? (
              <span className="block text-[11px] text-muted">ada promo di sumber</span>
            ) : null}
          </div>
          <AddButton product={product} compact={!large} className={cx(product.availability === "out_of_stock" && "w-auto")} />
        </div>
      </div>
    </article>
  );
}
