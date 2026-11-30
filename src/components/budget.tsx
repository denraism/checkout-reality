"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Check, Wallet, X } from "lucide-react";
import { BUDGET_MAX, BUDGET_MIN, DEFAULT_BUDGET, resetSimulation, useBudget, useBudgetDialog, useSim } from "@/lib/store";
import { formatIDR, formatIDRCompact } from "@/lib/finance/format";
import { Button, cx } from "./ui";
import { MoneyInput } from "./money-input";

export const VIRTUAL_NOTE = "Ini hanya uang virtual untuk mencoba pengalaman berbelanja. Tidak menggunakan uang sungguhan.";
const presets = [250_000, 500_000, 1_000_000, 2_500_000, 5_000_000];

function validate(amount: number): string {
  if (!amount) return "Isi nominal budget.";
  if (amount < BUDGET_MIN) return `Minimal ${formatIDR(BUDGET_MIN)}.`;
  if (amount > BUDGET_MAX) return `Maksimal ${formatIDR(BUDGET_MAX)}. Ini simulasi, bukan mimpi.`;
  return "";
}

/** Header button: always shows what is left after the cart, opens the budget dialog. */
export function BudgetPill() {
  const { ready, remaining, over } = useBudget();
  const setOpen = useBudgetDialog((s) => s.setOpen);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className={cx(
        "inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-control)] border bg-surface px-2.5 text-[13px] font-semibold transition-colors hover:border-ink sm:gap-2 sm:px-3",
        ready && over ? "border-danger/50 text-danger" : "border-line-strong",
      )}
      aria-label={ready ? `Budget simulasi, sisa ${formatIDR(remaining)}. Atur budget` : "Budget simulasi"}
    >
      <Wallet className="h-[17px] w-[17px]" strokeWidth={1.8} />
      <span className="num">{ready ? formatIDRCompact(remaining) : formatIDRCompact(DEFAULT_BUDGET)}</span>
    </button>
  );
}

/** Marketplace / checkout strip: the virtual budget, what is left, and the Atur Budget button. */
export function BudgetBanner({ className }: { className?: string }) {
  const { ready, balance, cartTotal, remaining, over, debt } = useBudget();
  const setOpen = useBudgetDialog((s) => s.setOpen);
  const shownBalance = ready ? balance : DEFAULT_BUDGET;
  return (
    <section
      aria-label="Budget simulasi"
      className={cx("flex flex-col gap-4 border-y border-line py-5 sm:flex-row sm:items-center sm:justify-between", className)}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-semibold">Budget Simulasi Kamu</p>
        <p className="num mt-0.5 text-[1.7rem] font-medium leading-tight tracking-[-0.03em]">{formatIDR(shownBalance)}</p>
        <p className="mt-1 max-w-md text-[12.5px] text-muted">{VIRTUAL_NOTE}</p>
      </div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3 sm:flex-nowrap sm:text-right">
        {ready && cartTotal > 0 ? (
          <div>
            <p className="text-[12px] text-muted">Sisa setelah keranjang</p>
            <p className={cx("num text-[1.05rem] font-medium", over ? "text-danger" : "text-success")}>{formatIDR(remaining)}</p>
            {over ? <p className="text-[11.5px] text-danger">Keranjang melebihi budget</p> : null}
          </div>
        ) : null}
        {ready && debt > 0 ? (
          <div>
            <p className="text-[12px] text-muted">Tagihan virtual</p>
            <p className="num text-[1.05rem] font-medium text-danger">{formatIDR(debt)}</p>
          </div>
        ) : null}
        <Button variant="outline" onClick={() => setOpen(true)} className="shrink-0">
          Atur Budget
        </Button>
      </div>
    </section>
  );
}

/** The one place to see and change the virtual budget, or reset the whole simulation. */
export function BudgetDialog() {
  const open = useBudgetDialog((s) => s.open);
  const setOpen = useBudgetDialog((s) => s.setOpen);
  const { balance, cartTotal, remaining, over, debt } = useBudget();
  const setBudget = useSim((s) => s.setBudget);
  const [choice, setChoice] = useState<number | "custom">(DEFAULT_BUDGET);
  const [custom, setCustom] = useState(0);
  const [touched, setTouched] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saved, setSaved] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, setOpen]);

  const amount = choice === "custom" ? custom : choice;
  const error = choice === "custom" && touched ? validate(custom) : "";
  const close = () => {
    setOpen(false);
    setConfirmReset(false);
    setTouched(false);
    setSaved(false);
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Tutup" className="absolute inset-0 bg-ink/35" onClick={close} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="budget-title"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative max-h-[92dvh] w-full max-w-[460px] overflow-y-auto rounded-t-[18px] bg-bg p-6 sm:rounded-[18px] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p id="budget-title" className="text-[13px] font-semibold">
                  Budget Simulasi Kamu
                </p>
                <p className="num mt-1 text-[2.1rem] font-medium leading-none tracking-[-0.03em]">{formatIDR(balance)}</p>
              </div>
              <button ref={closeRef} type="button" onClick={close} aria-label="Tutup" className="grid h-9 w-9 place-items-center rounded-full hover:bg-plate">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-[13px] text-muted">{VIRTUAL_NOTE}</p>

            <dl className="num mt-5 space-y-1.5 border-y border-line py-4 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-muted">Keranjang</dt>
                <dd>{formatIDR(cartTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Sisa setelah keranjang</dt>
                <dd className={over ? "text-danger" : "text-success"}>{formatIDR(remaining)}</dd>
              </div>
              {debt > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-muted">Tagihan virtual berjalan</dt>
                  <dd className="text-danger">{formatIDR(debt)}</dd>
                </div>
              ) : null}
            </dl>

            <p className="mt-6 text-[14px] font-semibold">Atur Budget</p>
            <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Pilih budget">
              {presets.map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={choice === v}
                  onClick={() => {
                    setChoice(v);
                    setSaved(false);
                  }}
                  className={cx(
                    "num h-10 rounded-[var(--radius-control)] border text-[13px] transition-colors",
                    choice === v ? "border-ink bg-ink text-white" : "border-line-strong bg-surface hover:border-ink",
                  )}
                >
                  {formatIDR(v)}
                </button>
              ))}
              <button
                type="button"
                role="radio"
                aria-checked={choice === "custom"}
                onClick={() => {
                  setChoice("custom");
                  setSaved(false);
                }}
                className={cx(
                  "h-10 rounded-[var(--radius-control)] border text-[13px] font-semibold transition-colors",
                  choice === "custom" ? "border-ink bg-ink text-white" : "border-line-strong bg-surface hover:border-ink",
                )}
              >
                Nominal sendiri
              </button>
            </div>
            {choice === "custom" ? (
              <div className="mt-3">
                <label htmlFor="budget-custom" className="sr-only">
                  Nominal budget
                </label>
                <MoneyInput
                  id="budget-custom"
                  value={custom}
                  invalid={Boolean(error)}
                  placeholder="Contoh: Rp750.000"
                  describedBy="budget-custom-help"
                  onChange={(v) => {
                    setCustom(v);
                    setTouched(true);
                    setSaved(false);
                  }}
                />
                <p id="budget-custom-help" className={cx("mt-1.5 text-[12px]", error ? "text-danger" : "text-muted")} role={error ? "alert" : undefined}>
                  {error || `Antara ${formatIDR(BUDGET_MIN)} dan ${formatIDR(BUDGET_MAX)}.`}
                </p>
              </div>
            ) : null}
            <Button
              className="mt-5 w-full"
              size="lg"
              variant="accent"
              onClick={() => {
                setTouched(true);
                if (validate(amount)) return;
                setBudget(amount);
                setSaved(true);
              }}
            >
              {saved ? (
                <>
                  <Check className="h-4 w-4" /> Budget diperbarui
                </>
              ) : (
                `Pakai budget ${amount && !validate(amount) ? formatIDR(amount) : "ini"}`
              )}
            </Button>
            <p className="mt-2 text-center text-[12px] text-muted">Saldo virtualmu diganti menjadi nominal ini.</p>

            <div className="mt-6 border-t border-line pt-4 text-[13px]">
              {confirmReset ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>Hapus keranjang, laporan, dan tagihan virtual?</span>
                  <span className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setConfirmReset(false)}>
                      Batal
                    </Button>
                    <Button
                      size="sm"
                      className="bg-danger hover:bg-danger/90"
                      onClick={() => {
                        resetSimulation();
                        setChoice(DEFAULT_BUDGET);
                        setConfirmReset(false);
                        setSaved(false);
                      }}
                    >
                      Ya, reset
                    </Button>
                  </span>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmReset(true)} className="text-muted hover:text-danger">
                  Reset simulasi (budget kembali {formatIDR(DEFAULT_BUDGET)})
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export function OpenBudgetButton({ children, className, variant = "outline" }: { children: React.ReactNode; className?: string; variant?: "outline" | "ink" | "ghost" }) {
  const setOpen = useBudgetDialog((s) => s.setOpen);
  return (
    <Button variant={variant} className={className} onClick={() => setOpen(true)}>
      {children}
    </Button>
  );
}
