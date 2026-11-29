"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { CategoryId, NeedLevel, Product } from "@/lib/types";
import { products, brands } from "@/lib/data/products";
import { categories, collections, needLabel } from "@/lib/data/catalog";
import { formatIDR, formatIDRCompact, parseIDR } from "@/lib/finance/format";
import { ProductCard } from "./product-card";
import { CategoryRail } from "./category-tiles";
import { BudgetBanner } from "./budget";
import { Button, Container, cx, inputClass } from "./ui";

type Sort = "rekomendasi" | "termurah" | "termahal" | "nama" | "gengsi";

const priceBuckets = [
  { id: "lt500", label: "< Rp500 rb", min: 0, max: 500_000 },
  { id: "500-2", label: "Rp500 rb – 2 jt", min: 500_000, max: 2_000_000 },
  { id: "2-10", label: "Rp2 – 10 jt", min: 2_000_000, max: 10_000_000 },
  { id: "10-30", label: "Rp10 – 30 jt", min: 10_000_000, max: 30_000_000 },
  { id: "gt30", label: "> Rp30 jt", min: 30_000_000, max: Infinity },
];

interface Filters {
  q: string;
  cats: CategoryId[];
  brands: string[];
  needs: NeedLevel[];
  min: number;
  max: number;
  collection: string | null;
  hideSoldOut: boolean;
}

const empty: Filters = { q: "", cats: [], brands: [], needs: [], min: 0, max: 0, collection: null, hideSoldOut: false };

function applyFilters(list: Product[], f: Filters, sort: Sort) {
  const q = f.q.trim().toLowerCase();
  const coll = f.collection ? collections.find((c) => c.id === f.collection) : null;
  const out = list.filter((p) => {
    if (coll && !coll.ids.includes(p.productId)) return false;
    if (f.cats.length && !f.cats.includes(p.category)) return false;
    if (f.brands.length && !f.brands.includes(p.brand)) return false;
    if (f.needs.length && !f.needs.includes(p.need)) return false;
    if (f.hideSoldOut && p.availability === "out_of_stock") return false;
    const hi = p.priceMax ?? p.price;
    if (f.min > 0 && hi < f.min) return false;
    if (f.max > 0 && p.price > f.max) return false;
    if (q) {
      const hay = `${p.brand} ${p.productName} ${p.model} ${p.variant} ${p.category}`.toLowerCase();
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  const gengsi = (p: Product) =>
    (p.badges.includes("GENGSI LEVEL 99") ? 3 : 0) + (p.badges.includes("STATUS SYMBOL") ? 2 : 0) + p.price / 1e9;
  switch (sort) {
    case "termurah":
      return out.sort((a, b) => a.price - b.price);
    case "termahal":
      return out.sort((a, b) => (b.priceMax ?? b.price) - (a.priceMax ?? a.price));
    case "nama":
      return out.sort((a, b) => `${a.brand} ${a.productName}`.localeCompare(`${b.brand} ${b.productName}`, "id"));
    case "gengsi":
      return out.sort((a, b) => gengsi(b) - gengsi(a));
    default:
      return coll ? out.sort((a, b) => coll.ids.indexOf(a.productId) - coll.ids.indexOf(b.productId)) : out;
  }
}

const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((v) => v !== x) : [...xs, x]);

export function Marketplace() {
  const params = useSearchParams();
  const [f, setF] = useState<Filters>(() => ({
    ...empty,
    cats: (params.get("kategori")?.split(",").filter((c) => categories.some((x) => x.id === c)) as CategoryId[]) ?? [],
    collection: collections.some((c) => c.id === params.get("koleksi")) ? params.get("koleksi") : null,
    q: params.get("q") ?? "",
  }));
  const [sort, setSort] = useState<Sort>("rekomendasi");
  const [sheet, setSheet] = useState(false);
  const deferredQ = useDeferredValue(f.q);
  const list = useMemo(() => applyFilters([...products], { ...f, q: deferredQ }, sort), [f, deferredQ, sort]);

  // Keep the URL shareable without re-rendering the route.
  useEffect(() => {
    const sp = new URLSearchParams();
    if (f.cats.length) sp.set("kategori", f.cats.join(","));
    if (f.collection) sp.set("koleksi", f.collection);
    if (deferredQ) sp.set("q", deferredQ);
    const qs = sp.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [f.cats, f.collection, deferredQ]);

  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheet]);

  const activeCount =
    f.cats.length + f.brands.length + f.needs.length + (f.min || f.max ? 1 : 0) + (f.hideSoldOut ? 1 : 0);
  const activeCollection = collections.find((c) => c.id === f.collection);

  return (
    <>
      <Container className="pt-10 md:pt-14">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="display-lg">Flex Marketplace</h1>
            <p className="mt-3 max-w-xl text-[15px] text-muted">
              {products.length} produk asli dengan harga referensi Indonesia. Belanjanya simulasi, godaannya asli.
            </p>
          </div>
          <div className="relative w-full lg:w-[380px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={f.q}
              onChange={(e) => setF({ ...f, q: e.target.value })}
              placeholder="Cari iPhone, Samba, sunscreen…"
              aria-label="Cari produk"
              className={cx(inputClass, "h-12 pl-10")}
            />
          </div>
        </div>

        <BudgetBanner className="mt-8" />

        {/* Collections */}
        <div className="no-scrollbar -mx-4 mt-8 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <button
            type="button"
            onClick={() => setF({ ...f, collection: null })}
            className={cx(
              "h-9 shrink-0 rounded-full border px-4 text-[12.5px] font-semibold",
              !f.collection ? "border-ink bg-ink text-white" : "border-line-strong bg-surface hover:border-ink",
            )}
          >
            Semua produk
          </button>
          {collections.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setF({ ...f, collection: f.collection === c.id ? null : c.id })}
              className={cx(
                "num h-9 shrink-0 rounded-full border px-4 text-[11.5px] font-medium tracking-[0.02em]",
                f.collection === c.id ? "border-orange bg-orange text-white" : "border-line-strong bg-surface hover:border-ink",
              )}
            >
              {c.title}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          {activeCollection ? (
            <motion.p
              key={activeCollection.id}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 text-[14px] text-muted"
            >
              {activeCollection.line}
            </motion.p>
          ) : null}
        </AnimatePresence>
        <div className="mt-8">
          <CategoryRail
            active={f.cats}
            onSelect={(id) => setF({ ...f, cats: f.cats.length === 1 && f.cats[0] === id ? [] : [id] })}
          />
        </div>
      </Container>

      <Container className="mt-8 grid gap-10 lg:grid-cols-[230px_1fr]">
        <aside className="hidden lg:block" aria-label="Filter produk">
          <FilterPanel f={f} setF={setF} />
        </aside>

        <div>
          <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
            <p className="text-[13px] text-muted" aria-live="polite">
              <span className="num text-ink">{list.length}</span> produk
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSheet(true)}
                className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[13px] font-semibold lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" /> Filter{activeCount ? ` (${activeCount})` : ""}
              </button>
              <label className="sr-only" htmlFor="sort">
                Urutkan
              </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="h-9 rounded-[var(--radius-control)] border border-line-strong bg-surface px-2.5 text-[13px] font-medium"
              >
                <option value="rekomendasi">Rekomendasi</option>
                <option value="termurah">Harga terendah</option>
                <option value="termahal">Harga tertinggi</option>
                <option value="nama">Nama A–Z</option>
                <option value="gengsi">Paling gengsi</option>
              </select>
            </div>
          </div>

          {list.length === 0 ? (
            <div className="py-24 text-center">
              <p className="display-sm">Tidak ada barang yang cocok.</p>
              <p className="mt-2 text-muted">Dompetmu mengucapkan terima kasih. Coba longgarkan filternya.</p>
              <Button variant="outline" className="mt-6" onClick={() => setF(empty)}>
                Hapus semua filter
              </Button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4">
              {list.map((p, i) => (
                <ProductCard key={p.productId} product={p} priority={i < 4} />
              ))}
            </div>
          )}

          <p className="mt-16 max-w-2xl text-[13px] leading-relaxed text-muted">
            Harga adalah referensi statis yang kami kumpulkan pada 29 November 2026 dari toko resmi, reseller resmi, media,
            dan marketplace Indonesia. Bukan harga langsung (live), dan bisa sudah berubah.{" "}
            <Link href="/metodologi" className="link-underline text-ink">
              Lihat metodologi dan semua sumbernya
            </Link>
            .
          </p>
        </div>
      </Container>

      {/* Mobile filter sheet */}
      <AnimatePresence>
        {sheet ? (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button type="button" aria-label="Tutup filter" className="absolute inset-0 bg-ink/30" onClick={() => setSheet(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filter produk"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-[16px] bg-bg px-4 pb-24 pt-4"
            >
              <div className="sticky top-0 -mx-4 mb-2 flex items-center justify-between border-b border-line bg-bg px-4 pb-3">
                <p className="font-display text-lg font-bold">Filter</p>
                <button type="button" onClick={() => setSheet(false)} aria-label="Tutup" className="grid h-9 w-9 place-items-center">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <FilterPanel f={f} setF={setF} />
              <div className="fixed inset-x-0 bottom-0 flex gap-2 border-t border-line bg-bg p-4">
                <Button variant="outline" className="flex-1" onClick={() => setF({ ...empty, q: f.q, collection: f.collection })}>
                  Reset
                </Button>
                <Button className="flex-1" onClick={() => setSheet(false)}>
                  Lihat {list.length} produk
                </Button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function FilterPanel({ f, setF }: { f: Filters; setF: (f: Filters) => void }) {
  const [brandQ, setBrandQ] = useState("");
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [minText, setMinText] = useState(f.min ? String(f.min) : "");
  const [maxText, setMaxText] = useState(f.max ? String(f.max) : "");
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    products.forEach((p) => m.set(p.category, (m.get(p.category) ?? 0) + 1));
    return m;
  }, []);
  const brandList = brands.filter((b) => b.toLowerCase().includes(brandQ.toLowerCase()));
  const visibleBrands = showAllBrands || brandQ ? brandList : brandList.slice(0, 10);
  const bucketActive = (b: (typeof priceBuckets)[number]) => f.min === b.min && f.max === (b.max === Infinity ? 0 : b.max);

  return (
    <div className="space-y-8 text-[14px]">
      <fieldset>
        <legend className="mb-3 text-[13px] font-semibold">Kategori</legend>
        <ul className="space-y-1.5">
          {categories.map((c) => (
            <li key={c.id}>
              <label className="flex cursor-pointer items-center justify-between gap-2 py-0.5">
                <span className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={f.cats.includes(c.id)}
                    onChange={() => setF({ ...f, cats: toggle(f.cats, c.id) })}
                    className="h-4 w-4 accent-[var(--color-orange)]"
                  />
                  {c.short}
                </span>
                <span className="num text-[12px] text-muted">{counts.get(c.id)}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-[13px] font-semibold">Harga</legend>
        <div className="flex flex-wrap gap-1.5">
          {priceBuckets.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                const active = bucketActive(b);
                const min = active ? 0 : b.min;
                const max = active ? 0 : b.max === Infinity ? 0 : b.max;
                setMinText(min ? String(min) : "");
                setMaxText(max ? String(max) : "");
                setF({ ...f, min, max });
              }}
              className={cx(
                "num rounded-full border px-2.5 py-1 text-[11.5px]",
                bucketActive(b) ? "border-ink bg-ink text-white" : "border-line-strong bg-surface hover:border-ink",
              )}
            >
              {b.label}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input
            inputMode="numeric"
            aria-label="Harga minimum"
            placeholder="Min"
            value={minText ? formatIDR(parseIDR(minText)) : ""}
            onChange={(e) => {
              const v = parseIDR(e.target.value);
              setMinText(v ? String(v) : "");
              setF({ ...f, min: v });
            }}
            className={cx(inputClass, "num h-9 px-2.5 text-[12.5px]")}
          />
          <input
            inputMode="numeric"
            aria-label="Harga maksimum"
            placeholder="Maks"
            value={maxText ? formatIDR(parseIDR(maxText)) : ""}
            onChange={(e) => {
              const v = parseIDR(e.target.value);
              setMaxText(v ? String(v) : "");
              setF({ ...f, max: v });
            }}
            className={cx(inputClass, "num h-9 px-2.5 text-[12.5px]")}
          />
        </div>
        {f.min && f.max && f.min > f.max ? (
          <p className="mt-2 text-[12px] text-danger">Harga minimum lebih besar dari maksimum. Mimpi boleh, logika jangan.</p>
        ) : f.max ? (
          <p className="mt-2 text-[12px] text-muted">Sampai {formatIDRCompact(f.max)}</p>
        ) : null}
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-[13px] font-semibold">Kebutuhan atau keinginan</legend>
        <ul className="space-y-1.5">
          {(Object.keys(needLabel) as NeedLevel[]).map((n) => (
            <li key={n}>
              <label className="flex cursor-pointer items-center gap-2.5 py-0.5">
                <input
                  type="checkbox"
                  checked={f.needs.includes(n)}
                  onChange={() => setF({ ...f, needs: toggle(f.needs, n) })}
                  className="h-4 w-4 accent-[var(--color-orange)]"
                />
                {needLabel[n]}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-[13px] font-semibold">Merek</legend>
        <input
          type="search"
          value={brandQ}
          onChange={(e) => setBrandQ(e.target.value)}
          placeholder="Cari merek"
          aria-label="Cari merek"
          className={cx(inputClass, "mb-2 h-9 text-[13px]")}
        />
        <ul className="space-y-1.5">
          {visibleBrands.map((b) => (
            <li key={b}>
              <label className="flex cursor-pointer items-center gap-2.5 py-0.5">
                <input
                  type="checkbox"
                  checked={f.brands.includes(b)}
                  onChange={() => setF({ ...f, brands: toggle(f.brands, b) })}
                  className="h-4 w-4 accent-[var(--color-orange)]"
                />
                {b}
              </label>
            </li>
          ))}
        </ul>
        {!brandQ && brandList.length > 10 ? (
          <button type="button" onClick={() => setShowAllBrands((v) => !v)} className="mt-2 text-[13px] font-semibold link-underline">
            {showAllBrands ? "Tampilkan lebih sedikit" : `Semua ${brandList.length} merek`}
          </button>
        ) : null}
      </fieldset>

      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={f.hideSoldOut}
          onChange={() => setF({ ...f, hideSoldOut: !f.hideSoldOut })}
          className="h-4 w-4 accent-[var(--color-orange)]"
        />
        Sembunyikan yang stoknya habis
      </label>
    </div>
  );
}
