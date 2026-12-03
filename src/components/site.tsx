"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import { cartTotals, hydrateStores, useCart, useHydrated, useSim } from "@/lib/store";
import { formatIDR, formatIDRCompact } from "@/lib/finance/format";
import { Container, cx } from "./ui";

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

/** Loads the saved cart and simulation from this browser. Renders nothing. */
export function Providers() {
  useEffect(() => {
    hydrateStores();
  }, []);
  return null;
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

function ReportLink() {
  const ready = useHydrated();
  const last = useSim((s) => s.last);
  if (!ready || !last) return null;
  return (
    <Link href="/laporan" className="hidden h-10 items-center whitespace-nowrap rounded-[var(--radius-control)] px-3 text-sm font-semibold text-orange-deep hover:bg-orange-soft lg:inline-flex">
      Hasil simulasi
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
            </Container>
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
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
            Simulasi edukasi keuangan. Semua transaksi tidak nyata, tanpa pembayaran sungguhan. Tidak perlu daftar, dan kami
            tidak meminta data pribadi, rekening, kartu, atau NIK. Keranjangmu hanya tersimpan di browsermu.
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
            <li><Link className="hover:text-ink" href="/#pancasila">Nilai Pancasila</Link></li>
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
