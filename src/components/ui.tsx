"use client";

import Link from "next/link";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { forwardRef, useEffect, useRef, useState, type CSSProperties, type ComponentProps, type ReactNode } from "react";
import {
  Bike,
  Camera,
  Coffee,
  Droplets,
  Footprints,
  Gamepad2,
  GraduationCap,
  Laptop,
  Minus,
  Plus,
  Shirt,
  Smartphone,
  SprayCan,
  Watch,
  type LucideIcon,
} from "lucide-react";
import type { CategoryId, Product } from "@/lib/types";
import { formatDate, formatIDR, formatPct } from "@/lib/finance/format";
import { priceTypeLabel } from "@/lib/data/catalog";

import { cx } from "@/lib/cx";
export { cx };

// ───────────────────────────── Buttons

type Variant = "ink" | "accent" | "outline" | "ghost" | "soft";
const variants: Record<Variant, string> = {
  ink: "bg-ink text-white hover:bg-black",
  accent: "bg-orange text-white hover:bg-orange-deep",
  outline: "border border-line-strong bg-surface text-ink hover:border-ink",
  ghost: "text-ink hover:bg-plate",
  soft: "bg-orange-soft text-orange-deep hover:bg-[#ffe4d4]",
};
const sizes = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-11 px-5 text-sm",
  lg: "h-13 px-7 text-[15px]",
};
const base =
  "inline-flex items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold tracking-[-0.01em] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-45 select-none whitespace-nowrap";

export const Button = forwardRef<
  HTMLButtonElement,
  ComponentProps<"button"> & { variant?: Variant; size?: keyof typeof sizes }
>(function Button({ variant = "ink", size = "md", className, ...rest }, ref) {
  return <button ref={ref} className={cx(base, variants[variant], sizes[size], className)} {...rest} />;
});

export function ButtonLink({
  variant = "ink",
  size = "md",
  className,
  ...rest
}: ComponentProps<typeof Link> & { variant?: Variant; size?: keyof typeof sizes }) {
  return <Link className={cx(base, variants[variant], sizes[size], className)} {...rest} />;
}

// ───────────────────────────── Price

export function Price({
  value,
  max,
  className,
  muted,
}: {
  value: number;
  max?: number;
  className?: string;
  muted?: boolean;
}) {
  return (
    <span className={cx("num", muted && "text-muted", className)}>
      <span className="whitespace-nowrap">{formatIDR(value)}</span>
      {max && max > value ? (
        <>
          {" "}
          <span className="whitespace-nowrap text-muted">– {formatIDR(max)}</span>
        </>
      ) : null}
    </span>
  );
}

export function PriceReference({ product, className }: { product: Product; className?: string }) {
  return (
    <p className={cx("text-[12px] leading-relaxed text-muted", className)}>
      Price reference:{" "}
      <a href={product.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-underline text-ink/80">
        {product.sourceName}
      </a>{" "}
      · Last verified: {formatDate(product.verifiedAt)}
      {product.sourceDate && product.sourceDate !== product.verifiedAt ? (
        <> · Data sumber: {formatDate(product.sourceDate)}</>
      ) : null}
      <span className="block text-muted/90">{priceTypeLabel[product.priceType]}</span>
    </p>
  );
}

// ───────────────────────────── Badges


export const categoryIcon: Record<CategoryId, LucideIcon> = {
  gadget: Smartphone,
  komputer: Laptop,
  sneakers: Footprints,
  fashion: Shirt,
  skincare: Droplets,
  parfum: SprayCan,
  lifestyle: Watch,
  gaming: Gamepad2,
  kamera: Camera,
  kopi: Coffee,
  kuliah: GraduationCap,
  transportasi: Bike,
};

export const plateTint: Record<CategoryId, string> = {
  gadget: "#eceef0",
  komputer: "#eeeee9",
  sneakers: "#f2ede6",
  fashion: "#eeebe5",
  skincare: "#f4ebe6",
  parfum: "#f0ebed",
  lifestyle: "#ebeee9",
  gaming: "#ebecf1",
  kamera: "#efede9",
  kopi: "#f1e9e0",
  kuliah: "#ecefea",
  transportasi: "#edece6",
};

/**
 * Product photo when we have a verified official image, otherwise a typographic plate.
 * Hotlinked images that fail to load fall back to the plate as well.
 */
export function ProductImage({
  product,
  className,
  size = "md",
  priority,
}: {
  product: Product;
  className?: string;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const Icon = categoryIcon[product.category];
  const showImg = product.image && !failed;
  return (
    <div
      className={cx("relative isolate overflow-hidden", className)}
      style={{ backgroundColor: plateTint[product.category] }}
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.image}
          alt={`${product.brand} ${product.productName}`}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={cx(
            "absolute inset-0 h-full w-full transition-transform duration-700 ease-[var(--ease-out-soft)]",
            product.imageFit === "cover" ? "object-cover" : "object-contain p-[9%] mix-blend-multiply",
          )}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col justify-between p-[8%]" aria-label={`${product.brand} ${product.productName}`} role="img">
          <div className="flex items-center justify-between text-muted">
            <span className="num text-[10px] tracking-[0.04em]">{product.model.toUpperCase().slice(0, 28)}</span>
            <Icon className="h-4 w-4" strokeWidth={1.6} />
          </div>
          <div>
            <p
              className={cx(
                "font-display font-extrabold leading-[0.9] tracking-[-0.045em] text-ink/90",
                size === "lg" ? "text-[clamp(2.4rem,6vw,4.5rem)]" : size === "sm" ? "text-[1.35rem]" : "text-[clamp(1.6rem,3vw,2.2rem)]",
              )}
            >
              {product.brand}
            </p>
            <p className={cx("mt-1.5 font-display font-semibold tracking-[-0.02em] text-ink/60", size === "sm" ? "text-[11px]" : "text-sm")}>
              {product.productName}
            </p>
          </div>
          <div className="absolute -bottom-6 -right-4 -z-10 opacity-[0.07]">
            <Icon className="h-40 w-40" strokeWidth={1} />
          </div>
        </div>
      )}
    </div>
  );
}

// ───────────────────────────── Count-up number

export function CountUp({
  value,
  format = formatIDR,
  className,
  duration = 1.1,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(0);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(from.current, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setShown(v),
    });
    from.current = value;
    return () => controls.stop();
  }, [inView, value, reduce, duration]);

  return (
    <span ref={ref} className={cx("num", className)}>
      {format(reduce || !inView ? value : shown)}
    </span>
  );
}

// ───────────────────────────── Form fields

export const inputClass =
  "h-11 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3.5 text-[15px] text-ink outline-none transition-colors placeholder:text-muted/70 focus:border-ink focus-visible:outline-2 focus-visible:outline-orange";

/**
 * Percentage slider with an orange track, the chosen value in large type, and −/+ buttons for one
 * step at a time (handy on small screens). Values move only in `step` increments.
 */
export function PercentSlider({
  id,
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
  className,
}: {
  id: string;
  label: string;
  /** Shown after the value, e.g. "per bulan". */
  unit?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  className?: string;
}) {
  const fill = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v / step) * step)));
  const text = `${formatPct(value, 1)}${unit ? ` ${unit}` : ""}`;
  const stepButton = "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:border-ink disabled:opacity-35";
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="min-w-0">
          <span className="block text-[13px] font-semibold">{label}</span>
          {unit ? <span className="block text-[12px] text-muted">{unit}</span> : null}
        </label>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" className={stepButton} onClick={() => set(value - step)} disabled={value <= min} aria-label={`Kurangi ${label.toLowerCase()} ${formatPct(step, 1)}`}>
            <Minus className="h-3.5 w-3.5" />
          </button>
          <output htmlFor={id} aria-live="polite" className="num min-w-[4.5rem] text-center text-[1.5rem] font-medium leading-none tracking-[-0.03em] text-orange-deep">
            {formatPct(value, 1)}
          </output>
          <button type="button" className={stepButton} onClick={() => set(value + step)} disabled={value >= max} aria-label={`Tambah ${label.toLowerCase()} ${formatPct(step, 1)}`}>
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
        aria-valuetext={text}
        className="range mt-1"
        style={{ "--fill": `${fill}%` } as CSSProperties}
      />
      <div className="num -mt-1 flex justify-between text-[11.5px] text-muted" aria-hidden>
        <span>{formatPct(min, 1)}</span>
        <span>{formatPct((min + max) / 2, 1)}</span>
        <span>{formatPct(max, 1)}</span>
      </div>
    </div>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cx("inline-flex rounded-[var(--radius-control)] border border-line-strong bg-surface p-0.5", className)}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            "num h-8 min-w-10 whitespace-nowrap rounded-[4px] px-2.5 text-[12.5px] transition-colors",
            o.value === value ? "bg-ink text-white" : "text-muted hover:text-ink",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ───────────────────────────── Layout helpers

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-10", className)}>{children}</div>;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("text-[13px] font-semibold text-orange-deep", className)}>{children}</p>;
}
