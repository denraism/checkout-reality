"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { LogOut, Menu, ShoppingBag, X } from "lucide-react";
import { cartTotals, hydrateStores, useAccount, useBudget, useCart, useHydrated, useSim } from "@/lib/store";
import { BudgetDialog, BudgetPill } from "./budget";
import { productInsights } from "@/lib/insights";
import { getProduct } from "@/lib/data/products";
import { addedLine } from "@/lib/copy";
import { formatIDR, formatIDRCompact } from "@/lib/finance/format";
import { Container, cx } from "./ui";
import { Avatar } from "./avatar";

const nav = [
  { href: "/", label: "Home" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/#cara-kerja", label: "How It Works" },
  { href: "/edukasi", label: "Financial Reality" },
];

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cx("group inline-flex items-center gap-2.5", className)} aria-label="Checkout Reality, beranda">
      <span aria-hidden className="relative grid h-8 w-8 place-items-center rounded-[7px] bg-ink text-white">
        <span className="absolute left-[7px] top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-bg" />
        <span className="num pl-2 text-[11px] font-semibold">Rp</span>
      </span>
      <span className="font-display text-[12.5px] font-extrabold uppercase leading-[0.95] tracking-[-0.01em]">
        Checkout
        <br />
        Reality
      </span>
    </Link>
  );
}

export function Providers() {
  useEffect(() => {
    hydrateStores();
  }, []);
  return (
    <>
      <CartToast />
      <BudgetDialog />
    </>
  );
}

function CartButton() {
  const ready = useHydrated();
  const lines = useCart((s) => s.lines);
  const { count, total } = cartTotals(lines);
  return (
    <Link
      href="/keranjang"
      className="relative inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-control)] border border-line-strong bg-surface px-2.5 text-sm font-semibold transition-colors hover:border-ink sm:gap-2 sm:px-3"
      aria-label={ready ? `Keranjang, ${count} barang, total ${formatIDR(total)}` : "Keranjang"}
    >
      <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.8} />
      <span className="num text-[13px]">{ready ? count : 0}</span>
      {ready && total > 0 ? (
        <span className="num hidden whitespace-nowrap border-l border-line pl-2 text-[12.5px] font-medium text-muted xl:inline">
          {formatIDRCompact(total)}
        </span>
      ) : null}
    </Link>
  );
}

function AccountArea({ onNavigate }: { onNavigate?: () => void }) {
  const ready = useHydrated();
  const session = useAccount((s) => s.session);
  const card = useAccount((s) => (s.session ? s.cards[s.session] : undefined));
  const logout = useAccount((s) => s.logout);
  const router = useRouter();
  if (!ready) return <div className="h-10 w-40" aria-hidden />;
  if (!session)
    return (
      <div className="flex items-center gap-1">
        <Link href="/masuk" onClick={onNavigate} className="h-10 rounded-[var(--radius-control)] px-3 text-sm font-semibold leading-10 hover:bg-plate">
          Login
        </Link>
        <Link
          href="/daftar"
          onClick={onNavigate}
          className="h-10 rounded-[var(--radius-control)] bg-ink px-4 text-sm font-semibold leading-10 text-white hover:bg-black"
        >
          Register
        </Link>
      </div>
    );
  return (
    <div className="flex items-center gap-1">
      <Link
        href="/kartu"
        onClick={onNavigate}
        className="flex h-10 items-center gap-2 rounded-[var(--radius-control)] px-2 text-sm font-semibold hover:bg-plate"
      >
        <Avatar index={card?.avatar ?? 0} className="h-7 w-7" />
        <span className="max-w-[9rem] truncate md:hidden xl:inline">{card?.nickname || session}</span>
      </Link>
      <button
        type="button"
        onClick={() => {
          logout();
          onNavigate?.();
          router.push("/");
        }}
        className="grid h-10 w-10 place-items-center rounded-[var(--radius-control)] text-muted hover:bg-plate hover:text-ink"
        aria-label="Keluar"
        title="Keluar"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

function ReportLink() {
  const ready = useHydrated();
  const last = useSim((s) => s.last);
  if (!ready || !last) return null;
  return (
    <Link href="/laporan" className="hidden h-10 items-center whitespace-nowrap rounded-[var(--radius-control)] px-3 text-sm font-semibold text-orange-deep hover:bg-orange-soft lg:inline-flex">
      Laporanmu
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Close the mobile menu when the route changes (state derived during render, not in an effect).
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }

  const isActive = (href: string) => (href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href));

  return (
    <header
      className={cx(
        "sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300",
        scrolled || open ? "border-line bg-bg/90 backdrop-blur-md" : "border-transparent bg-bg",
      )}
    >
      <a href="#konten" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
        Lewati ke konten
      </a>
      <Container className="flex h-16 items-center gap-3 md:gap-6">
        <Logo />
        <nav className="hidden flex-1 items-center gap-1 md:flex" aria-label="Navigasi utama">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={cx(
                "h-10 whitespace-nowrap rounded-[var(--radius-control)] px-2.5 text-sm leading-10 transition-colors lg:px-3",
                isActive(n.href) ? "font-semibold text-ink" : "text-muted hover:text-ink",
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <ReportLink />
          <div className="hidden md:block">
            <AccountArea />
          </div>
          <BudgetPill />
          <CartButton />
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-[var(--radius-control)] border border-line-strong bg-surface md:hidden"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </Container>
      <AnimatePresence>
        {open ? (
          <motion.nav
            key="m"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-line md:hidden"
            aria-label="Navigasi seluler"
          >
            <Container className="flex flex-col gap-1 py-4">
              {[...nav, { href: "/laporan", label: "Hasil simulasi" }].map((n) => (
                <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="font-display py-2 text-2xl font-bold tracking-[-0.03em]">
                  {n.label}
                </Link>
              ))}
              <div className="mt-3 border-t border-line pt-4">
                <AccountArea onNavigate={() => setOpen(false)} />
              </div>
            </Container>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

/** Insight types whose question already appeared in a toast this session (so it never nags). */
const toastedInsights = new Set<string>();

function CartToast() {
  const lastAdded = useCart((s) => s.lastAdded);
  const [shown, setShown] = useState<{ id: string; at: number; question?: string } | null>(null);
  const seen = useRef(0);
  const pathname = usePathname();
  useEffect(() => {
    if (!lastAdded || lastAdded.at === seen.current) return;
    seen.current = lastAdded.at;
    const p = getProduct(lastAdded.id);
    const insight = p ? productInsights(p)[0] : undefined;
    const fresh = insight && !toastedInsights.has(insight.id);
    if (fresh) toastedInsights.add(insight.id);
    setShown({ ...lastAdded, question: fresh ? insight.pertanyaan[0].q : undefined });
    const t = setTimeout(() => setShown(null), fresh ? 6500 : 3800);
    return () => clearTimeout(t);
  }, [lastAdded]);
  const product = shown ? getProduct(shown.id) : undefined;
  const { remaining, over } = useBudget();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {product && pathname !== "/keranjang" ? (
          <motion.div
            key={shown!.at}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex w-full max-w-md items-center gap-4 rounded-[var(--radius-panel)] bg-ink p-3 pl-4 text-white shadow-[var(--shadow-lift)]"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold">{product.brand} {product.productName} masuk keranjang</p>
              {shown!.question ? (
                <p className="mt-0.5 text-[12.5px] leading-snug text-white/85">
                  Cek realita: {shown!.question}
                </p>
              ) : null}
              {over ? (
                <p className="truncate text-[12px] text-[#ffb4a8]">Melebihi budget simulasi {formatIDR(-remaining)}.</p>
              ) : (
                <p className="truncate text-[12px] text-white/60">
                  Sisa budget {formatIDR(remaining)}
                  {shown!.question ? "" : ` · ${addedLine(product.productId, shown!.at)}`}
                </p>
              )}
            </div>
            <Link href="/keranjang" className="shrink-0 rounded-[var(--radius-control)] bg-white px-3 py-2 text-[12.5px] font-semibold text-ink">
              Lihat keranjang
            </Link>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line bg-surface">
      <Container className="grid gap-12 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-5">
          <Logo />
          <p className="font-display max-w-sm text-[1.65rem] font-extrabold leading-[1.02] tracking-[-0.035em]">
            Your Cart. Your Choice. Your Consequences.
          </p>
          <p className="max-w-md text-[13px] leading-relaxed text-muted">
            Simulasi edukasi keuangan dengan uang virtual. Semua transaksi tidak nyata, tanpa pembayaran sungguhan. Kami tidak
            meminta data keuangan pribadi, rekening, kartu, atau NIK. Aktivitasmu hanya tersimpan di browsermu.
          </p>
        </div>
        <div>
          <p className="text-[13px] font-semibold">Jelajahi</p>
          <ul className="mt-3 space-y-2 text-[14px] text-muted">
            <li><Link className="hover:text-ink" href="/marketplace">Marketplace</Link></li>
            <li><Link className="hover:text-ink" href="/keranjang">Keranjang</Link></li>
            <li><Link className="hover:text-ink" href="/laporan">Hasil simulasi</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-[13px] font-semibold">Belajar</p>
          <ul className="mt-3 space-y-2 text-[14px] text-muted">
            <li><Link className="hover:text-ink" href="/edukasi">Financial Reality</Link></li>
            <li><Link className="hover:text-ink" href="/metodologi">Metodologi harga</Link></li>
            <li><Link className="hover:text-ink" href="/daftar">Buat kartu Calon Sultan</Link></li>
          </ul>
        </div>
      </Container>
      <div className="border-t border-line">
        <Container className="flex flex-col gap-2 py-5 text-[12px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <span className="num">YOUR WISHLIST IS RICH. YOUR BUDGET HAS LIMITS.</span>
          <span>Harga diriset 29 Nov 2026. Bukan harga langsung (live).</span>
        </Container>
      </div>
    </footer>
  );
}
