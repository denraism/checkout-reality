# Checkout Reality

**Belanja boleh. Sadar finansial tetap nomor satu.** A satirical e-commerce simulator for Indonesian teens, students and young adults. It looks like a premium marketplace, then quietly turns into a financial reality check: shop real products at real Indonesian reference prices, pick cash / installment / paylater / interest-bearing loan, and get a personal report of what that choice actually costs.

> Educational simulation only. Not a shop, not a lender, no real payments, no data leaves the browser.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # finance unit tests (vitest)
npm run build      # production build (103 prerendered pages)
```

Stack: Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Recharts, Zustand (local persistence), Lucide icons, html-to-image (PNG export).

## No personal data

Nobody is asked for income, spending, debts, bank accounts, cards or ID numbers. Every visitor starts with a **virtual budget of Rp1.000.000**, changed any time with **Atur Budget** (Rp250.000, Rp500.000, Rp1.000.000, Rp2.500.000, Rp5.000.000, or a validated custom amount). The cart shows what is left in real time and warns when it goes over; a cash checkout is refused when the virtual balance is too low. Cash checkouts reduce the virtual balance; installment, paylater and loan checkouts add virtual bills. **Reset simulasi** clears cart, report, bills and budget. Registration is optional; everything is stored in the browser.

## The journey

| Route | What happens |
| --- | --- |
| `/` | Landing: the self-printing struk hero, featured and trending products, how it works, the interactive "shopping trap", awareness topics |
| `/daftar`, `/masuk` | Optional. Short sign-up (username, optional email, password with strength meter) for the digital identity card. Accounts are local to the browser; passwords are stored only as a SHA-256 hash |
| `/kartu` | "Verifikasi Calon Sultan" identity card: name, nickname, 8 illustrated avatars, 8 titles, member number, decorative QR, PNG download / share |
| `/marketplace` | 88 products, search, category / brand / price / needs-vs-wants filters, sorting, three special collections |
| `/produk/[id]` | Detail with price source label, availability, promo and range notes, and a "before you press that button" cost preview |
| `/keranjang` | Persistent cart with quantity controls, contextual sarcasm and a receipt summary |
| `/checkout` | Two steps: four payment scenarios side by side with adjustable assumptions (cash is blocked when the virtual budget is too low), then the bill statement with a full payment schedule |
| `/laporan` | Financial Reality report built only from simulation activity: total, budget used, virtual balance left, item count, most expensive item, bill timeline, the visitor's own Butuh/Pengen tags, roast, recommendations, what-if, regret tool, receipt and shareable card |
| `/edukasi` | Eight short topics, each with an interactive widget (72-hour quarantine, resetting flash-sale timer, paylater calculator, flat vs effective rate, OJK pinjol cap, 50/30/20 budget, latte factor) |
| `/leaderboard` | Fictional "Paling boros" / "Paling waras" board with the visitor inserted |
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

Product photos: 51 of 88 products use imagery from the brand's own site, its newsroom, or the retailer page we checked, each reviewed by eye against the product name. The rest use a typographic plate instead of an unverified photo, and any hotlinked image that fails to load falls back to the plate. Illustrations (hero, report calendar, education topics, empty states) are inline SVG.

## Finance engine

`src/lib/finance/calc.ts` (pure functions, tested in `calc.test.ts`):

- Cash, flat-rate installment (admin fee billed with the first payment), paylater (tenor 1 = pay next month; optional capped late fee), annuity loan (provision fee paid up front).
- Effective annual cost via IRR (bisection), so a "2% flat per month" plan shows its real ~50% per year.
- Budget timeline, future value of savings, months-to-save, daily-rate cost.
- Edge cases: zero or negative amounts, zero rates, non-numeric input, rounding (schedules always sum exactly to the total).

All rates in the simulator are hypothetical assumptions the visitor can change. No real provider's terms are used and no partnership is implied.

## Design

See `DESIGN.md`. Bright editorial palette and type fixed by the brief (Manrope / Inter / Geist Mono); the recurring signature object is the thermal-paper struk.

Accounts and all state are stored locally (Zustand + localStorage). Supabase is not configured; the demo mode means nobody has to sign up.
