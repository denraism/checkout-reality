# Checkout Reality

**Your Cart. Your Choice. Your Consequences.** *Belanja adalah pilihan. Setiap pilihan memiliki konsekuensi.* A lightly satirical e-commerce simulator for Indonesian teens, students and young adults. It looks like a premium marketplace, then quietly turns into a financial reality check: shop real products at real Indonesian reference prices with a virtual budget, answer short contextual reflection notes, pick one of three virtual payment methods, and see what that choice costs.

> Educational simulation only. Not a shop, not a lender, no real payments, no data leaves the browser.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # finance unit tests (vitest)
npm run build      # production build (102 prerendered pages)
```

Stack: Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Recharts, Zustand (local persistence), Lucide icons, html-to-image (PNG export).

## No personal data

Nobody is asked for income, spending, debts, bank accounts, cards or ID numbers. Every visitor starts with a **virtual budget of Rp1.000.000**, changed any time with **Atur Budget** (Rp250.000, Rp500.000, Rp1.000.000, Rp2.500.000, Rp5.000.000, or a validated custom amount). The cart shows what is left in real time and warns when it goes over; a cash checkout is refused when the virtual balance is too low. Paying directly reduces the virtual balance; installment and paylater checkouts add virtual bills. **Reset simulasi** clears cart, report, bills and budget. Registration is optional; everything is stored in the browser.

## The journey

| Route | What happens |
| --- | --- |
| `/` | Landing: tagline hero with the self-printing struk, categories, featured and trending products, how it works, Pancasila values (Sila 2, 4, 5 tied to features), the interactive "shopping trap", education topics |
| `/daftar`, `/masuk` | Optional. Short sign-up (username, optional email, password with strength meter) for the digital identity card. Accounts are local to the browser; passwords are stored only as a SHA-256 hash |
| `/kartu` | "Verifikasi Calon Sultan" identity card: name, nickname, 8 illustrated avatars, 8 titles, member number, decorative QR, PNG download / share |
| `/marketplace` | 88 products, search, category / brand / price / needs-vs-wants filters, sorting, three special collections |
| `/produk/[id]` | Detail with price source label, availability, promo and range notes, photo credit, and a contextual **Cek realita** note |
| `/keranjang` | Persistent cart with quantity controls, Butuh/Pengen tags, cart-level Cek realita notes, budget rows and a receipt summary |
| `/checkout` | Two steps: three virtual methods side by side (Bayar Langsung, blocked when over budget; Cicilan Simulasi with 3/6/12 months and a 0% vs hypothetical-interest comparison; Bayar Nanti with due date and hypothetical fee), then the bill statement with its schedule |
| `/laporan` | Financial Reality Check built only from simulation activity: "Hasil Simulasi Belanja Kamu" sentences, summary numbers, same-cart comparison across methods, Needs vs Wants (the visitor's own tags), Spending Insight (categories and Cek realita answers), basket re-evaluation, three Financial Lessons, receipt and a numbers-only shareable card. No personality labels |
| `/edukasi` | Six short topics (impulse buying, discounts and FOMO, social pressure, installments, paylater, small habits), each a Situasi → Pertanyaan → Penjelasan → Pelajaran reflection, with a worked example or small demo instead of calculators, plus the Pancasila section |
| `/metodologi` | Every product's price, price type, source link and dates |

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

## Finance engine

`src/lib/finance/calc.ts` (pure functions, tested in `calc.test.ts`):

- Cash, flat-rate installment (admin fee billed with the first payment), paylater (tenor 1 = pay next month; optional capped late fee), annuity loan (provision fee paid up front).
- Effective annual cost via IRR (bisection), so a "2% flat per month" plan shows its real ~50% per year.
- Budget timeline, future value of savings, months-to-save, daily-rate cost.
- Edge cases: zero or negative amounts, zero rates, non-numeric input, rounding (schedules always sum exactly to the total).

`src/lib/finance/scenarios.ts` turns that engine into the three checkout methods with fixed, round, hypothetical assumptions: installment 0% or 2% flat per month plus 1% admin; paylater one bill after 30 days with a 3% fee and a 0.3%/day late-fee example. No real provider's terms are used and no partnership is implied.

## Contextual education

`src/lib/insights.ts` picks at most a few short notes based on what the visitor is doing (over budget, a discounted item, expensive sneakers, a smartphone, several similar items, adding many items quickly, and so on). Each note follows **Situasi → Pertanyaan → Penjelasan → Pelajaran** with two-option answers; answers are saved locally and summarized in the report. Notes sit inline on the product page and cart, plus at most one toast per note, so nothing pops up repeatedly.

## Design

See `DESIGN.md`. Bright editorial palette and type fixed by the brief (Manrope / Inter / Geist Mono); the recurring signature object is the thermal-paper struk.

Accounts and all state are stored locally (Zustand + localStorage). Supabase is not configured; the demo mode means nobody has to sign up.
