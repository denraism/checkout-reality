import { Check } from "lucide-react";
import { cx } from "./ui";

/** The three-step onboarding path: Register → Identitas digital → Marketplace. */
export function FlowSteps({ current }: { current: 0 | 1 | 2 }) {
  const steps = ["Daftar", "Identitas digital", "Marketplace"];
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]" aria-label="Alur">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2" aria-current={i === current ? "step" : undefined}>
          <span
            className={cx(
              "num grid h-6 w-6 place-items-center rounded-full text-[11px]",
              i < current ? "bg-success text-white" : i === current ? "bg-ink text-white" : "border border-line-strong text-muted",
            )}
          >
            {i < current ? <Check className="h-3.5 w-3.5" /> : i + 1}
          </span>
          <span className={i === current ? "font-semibold" : "text-muted"}>{s}</span>
          {i < steps.length - 1 ? <span className="mx-1 h-px w-5 bg-line-strong" aria-hidden /> : null}
        </li>
      ))}
    </ol>
  );
}
