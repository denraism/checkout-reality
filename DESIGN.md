# Checkout Reality — design notes

**Subject:** a satirical Indonesian marketplace that turns into a financial reality check.
**Audience:** Indonesian teens, students and young adults who shop on marketplaces and see paylater offers daily.
**Primary job:** make shopping feel tempting first, then make the cost of each payment choice impossible to ignore.

## Tokens (fixed by the brief)

| Role | Hex |
| --- | --- |
| Page background | `#FAF9F6` |
| Surface | `#FFFFFF` |
| Ink | `#242424` |
| Muted ink | `#77736E` |
| Signature orange | `#F47745` |
| Soft orange | `#FFF0E8` |
| Hairline | `#EAE7E1` |
| Success / warning / danger | `#4C9873` / `#D99B38` / `#D85B50` |

Type: Manrope (display, 700–800, tight negative tracking), Inter (body), Geist Mono (every rupiah, receipts, schedules; tabular numerals).

## The one bold thing: the struk

The thermal-paper receipt is the recurring object. It prints itself in the hero, it is the cart summary, it becomes the bill statement, and the report ends with a "Struk Kenyataan" you can download. Zigzag tear edges, mono type, dashed rules, a barcode. Everything around it stays quiet: open editorial layouts, hairlines, few shadows, restrained radii (6px controls, 10px panels, 16px image frames).

## Layout

Left-aligned editorial columns on a 12-column grid (max 1280px). Big Manrope headlines carry the voice; sections alternate between open text, image-led grids, and structured financial panels. Numbers only appear where the content is a real sequence (steps, rankings, payment months).

## Motion

One orchestrated moment on the landing page (the receipt printing while the saldo meter drains). Everything else moves only in response to the visitor: cart add, modal open, step change, number count-ups when results are revealed. `prefers-reduced-motion` turns it all off.

## Honesty rules baked into the UI

- Every price shows `Price reference: [source] · Last verified: [date]` and links to the source.
- Ranges, promos, launch prices and out-of-stock items are labelled, never dressed up as current retail.
- All rates in the simulator are labelled as hypothetical assumptions, never as any provider's terms.
