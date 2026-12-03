# Checkout Reality

**Your Cart. Your Choice. Your Consequences.** *Belanja adalah pilihan. Setiap pilihan memiliki konsekuensi.* A simple marketplace simulator for Indonesian teens, students and young adults: pick real products at real Indonesian reference prices, put them in the cart, choose how to pay, and immediately see the estimated installment or bill.

> Educational simulation only. Not a shop, not a lender, no real payments, no data leaves the browser.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # finance unit tests (vitest)
npm run build      # production build (99 prerendered pages)
```

Stack: Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Zustand (local persistence), Lucide icons, html-to-image (PNG export).

## No personal data

Nobody is asked to register or to give income, spending, debts, bank accounts, cards or ID numbers. The cart, the chosen payment options and the last saved result are stored only in the browser (Zustand + localStorage). **Reset simulasi** on the result page clears them.

## The journey

| Route | What happens |
| --- | --- |
| `/` | Landing: tagline hero with the self-printing struk and its three estimates, categories, featured products, how it works, Pancasila values (Sila 2, 4, 5) |
| `/marketplace` | 88 products: search, category rail, simple filters (category, price, brand, hide sold out), sorting. Cards show photo, name, price and an add-to-cart button |
| `/produk/[id]` | Detail with price source label, availability, promo and range notes, photo credit, quantity, add to cart, or "Beli sekarang" straight to the payment estimate |
| `/keranjang` | Cart: increase, decrease or remove items, automatic total, **Lanjut ke pembayaran** |
| `/checkout` | One-page payment simulator. Pick **Tunai**, **Cicilan** (tenor 3/6/12 months, interest slider 0–5% per month in 0.5% steps, default 1%) or **Paylater** (fee slider 0–10% per transaction in 0.5% steps, default 2%, due in 30 days). The total updates in real time as the slider, tenor or cart quantities change, with a price-vs-total bar, the formula with the actual numbers, a one-line explanation per method and, for installments, the month-by-month schedule. **Simpan hasil simulasi** saves the result |
| `/laporan` | Result: plain sentences about the simulation, summary numbers, the same cart compared across the three methods, upcoming bills, three lessons, and a downloadable receipt |
| `/edukasi` | Six short topics (impulse buying, discounts and FOMO, social pressure, installments, paylater, small habits), each a static Situasi → Tanya dirimu → Penjelasan → Pelajaran card with a worked example, plus the Pancasila section |
| `/metodologi` | Payment formulas, and every product's price, price type, source link and dates |

## Price data

`src/lib/data/products.ts` holds 88 products across 12 categories. Every price was checked on **29 November 2026** and carries `sourceName`, `sourceUrl`, `verifiedAt`, an optional `sourceDate` and a `priceType`:

| Price type | Count |
| --- | --- |
| Brand's own Indonesian store | 25 |
| Official price reported by Indonesian media | 22 |
| Single Indonesian retailer listing | 16 |
| Marketplace range | 14 |
| Authorized reseller list (iBox) | 5 |
| OTR dealer price | 3 |
| Outlet menu price | 2 |
| Third-party article | 1 |

Rules the UI enforces: ranges are shown as ranges and the simulator uses the low end; promo prices are stored separately and never used as the reference; out-of-stock items cannot be added; a pre-order item (Nintendo Switch 2, official Indonesian release 10 Dec 2026) is labelled. Some prices are older than the check date (launch prices); the source date is shown for those. This is a static snapshot, not live pricing.

Product photos: 61 of 88 products have a photo, each reviewed by eye against the product name and variant. Most come from the brand's own site, its newsroom, or the retailer page we checked; 8 are freely licensed Wikimedia Commons photos, credited (author and license) on the product page. The rest use a typographic plate instead of an unverified photo, and any hotlinked image that fails to load falls back to the plate. Illustrations (hero, report calendar, education topics, empty states) are inline SVG.

## Calculation logic

Calculations are pure functions, separate from the UI, with unit tests (`npm test`):

- `src/lib/finance/scenarios.ts`: the three methods.
  - Tunai: the cart total, paid today.
  - Cicilan (flat): `total bunga = harga produk × (bunga bulanan ÷ 100) × tenor`, `total pembayaran = harga produk + total bunga`, `cicilan per bulan = total pembayaran ÷ tenor`. Tenor 3, 6 or 12 months; interest 0–5% per month in 0.5% steps (default 1%). Example: Rp1.200.000, 6 months, 1% gives Rp72.000 interest, Rp1.272.000 total, Rp212.000 a month.
  - Paylater: `biaya = harga produk × (persentase ÷ 100)`, `total tagihan = harga produk + biaya`. Fee 0–10% per transaction in 0.5% steps (default 2%), one bill due 30 days later. Nothing is paid today.
  - Precision: percentages are kept as whole half-percent steps, so every product is an exact integer and rounding to rupiah happens once, half up, at the end. Every month pays the same installment and the last absorbs rounding, so the schedule always sums exactly to the total. The UI shows "≈" whenever a figure was rounded.
  - Validation: totals must be whole, non-negative and finite; tenor must be 3, 6 or 12 and percentages must sit on a 0.5% step inside their range, otherwise a `SimulationInputError` is thrown. Saved settings are clamped and snapped back into range.
- `src/lib/cart.ts`: cart rules (add, merge, quantity 1–20, remove, totals from catalog prices, cleaning saved lines).
- `src/lib/copy.ts`: wording for the result page, built only from the simulation's numbers.

All percentages are assumptions the visitor sets for an educational simulation. They are not the official rates of any bank, paylater provider or lender, and no partnership is implied. "Perhitungan ini merupakan simulasi edukasi dan bukan penawaran kredit atau pinjaman nyata." There is no payment gateway.

## Design

See `DESIGN.md`. Bright editorial palette and type fixed by the brief (Manrope / Inter / Geist Mono); the recurring signature object is the thermal-paper struk.

All state is stored locally (Zustand + localStorage). There are no accounts and no server-side storage.
