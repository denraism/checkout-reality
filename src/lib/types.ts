export type CategoryId =
  | "gadget"
  | "komputer"
  | "sneakers"
  | "fashion"
  | "skincare"
  | "parfum"
  | "lifestyle"
  | "gaming"
  | "kamera"
  | "kopi"
  | "kuliah"
  | "transportasi";

/**
 * How the reference price was obtained. Shown to the visitor next to every price.
 */
export type PriceType =
  | "official_store" // read from the brand's own Indonesian store page
  | "official_reported" // official price as reported by Indonesian media
  | "authorized_retail" // authorized reseller price list (e.g. iBox) as reported
  | "retailer" // a single Indonesian retailer / official marketplace listing
  | "marketplace_range" // range across several marketplace listings
  | "dealer_otr" // on-the-road dealer price (Jakarta) as reported
  | "menu_reference" // outlet menu price, varies by outlet
  | "third_party_report"; // price quoted by a third-party article, not the seller

export type Availability =
  | "in_stock" // the source showed it as available on the check date
  | "unknown" // the source did not state stock
  | "limited" // some variants/colours were sold out at the source
  | "out_of_stock" // the source listing was out of stock
  | "preorder"; // announced, not yet on sale

export type Badge =
  | "GENGSI LEVEL 99"
  | "FOMO APPROVED"
  | "CART MATERIAL"
  | "STATUS SYMBOL"
  | "NEEDS VS WANTS"
  | "FINANCIALLY QUESTIONABLE";

export type NeedLevel = "kebutuhan" | "tergantung" | "keinginan";

export interface Product {
  productId: string;
  brand: string;
  productName: string;
  model: string;
  variant: string;
  category: CategoryId;
  /** Reference price used by the simulator (IDR). For ranges this is the lowest verified price. */
  price: number;
  /** Upper bound when prices vary between retailers. */
  priceMax?: number;
  /** Verified non-promo price when the source showed a struck-through price. */
  originalPrice?: number;
  /** Promo price seen at the source. Never used as the reference price. */
  promoPrice?: number;
  currency: "IDR";
  image?: string;
  imageFit?: "contain" | "cover";
  /** Shown under the photo when it is not an exact match for the variant. */
  imageNote?: string;
  description: string;
  sarcasticDescription: string;
  sourceName: string;
  sourceUrl: string;
  /** Date the source itself reports (ISO), when it states one. */
  sourceDate?: string;
  /** Date we checked the source (ISO). */
  verifiedAt: string;
  priceType: PriceType;
  availability: Availability;
  availabilityNote?: string;
  priceNote?: string;
  badges: Badge[];
  need: NeedLevel;
}

/** The visitor's own label for an item: something they need, or something they want. */
export type NeedTag = "butuh" | "pengen";

export interface CartLine {
  productId: string;
  qty: number;
  addedAt: number;
  tag?: NeedTag;
}
