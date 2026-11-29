import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/** Thermal-paper receipt shell. Children are laid out in mono. */
export function Struk({
  children,
  className,
  title = "CHECKOUT REALITY",
  subtitle,
  footer,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className={cx("struk-wrap", className)}>
      <div className="struk px-5 pb-8 pt-7 text-[12.5px] leading-[1.6] sm:px-6">
        <p className="text-center text-[13px] font-semibold tracking-[0.08em]">{title}</p>
        {subtitle ? <p className="text-center text-[11.5px] text-muted">{subtitle}</p> : null}
        <hr className="struk-rule my-4" />
        {children}
        {footer ? (
          <>
            <hr className="struk-rule my-4" />
            {footer}
          </>
        ) : null}
        <div className="barcode mx-auto mt-5 h-9 w-4/5 opacity-80" aria-hidden />
      </div>
    </div>
  );
}

export function StrukRow({
  label,
  value,
  strong,
  tone,
  sub,
}: {
  label: ReactNode;
  value: ReactNode;
  strong?: boolean;
  tone?: "danger" | "success" | "muted";
  sub?: ReactNode;
}) {
  return (
    <div className={cx("flex items-baseline justify-between gap-4", strong && "text-[14px] font-semibold")}>
      <span className={cx("min-w-0", tone === "muted" && "text-muted")}>
        {label}
        {sub ? <span className="block text-[11px] text-muted">{sub}</span> : null}
      </span>
      <span
        className={cx(
          "shrink-0 text-right",
          tone === "danger" && "text-danger",
          tone === "success" && "text-success",
          tone === "muted" && "text-muted",
        )}
      >
        {value}
      </span>
    </div>
  );
}
