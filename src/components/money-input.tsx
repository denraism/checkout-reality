"use client";

import { useState } from "react";
import { formatIDR, parseIDR } from "@/lib/finance/format";
import { cx, inputClass } from "./ui";

/** Rupiah input: accepts "1500000", "1.500.000", "1,5jt", "750rb"; shows Rp1.500.000 when not focused. */
export function MoneyInput({
  id,
  value,
  onChange,
  placeholder,
  invalid,
  describedBy,
}: {
  id: string;
  value: number;
  onChange: (v: number) => void;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState(value ? String(value) : "");
  return (
    <input
      id={id}
      inputMode="numeric"
      autoComplete="off"
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      placeholder={placeholder}
      value={focused ? text : value ? formatIDR(value) : ""}
      onFocus={() => {
        setFocused(true);
        setText(value ? String(value) : "");
      }}
      onBlur={() => setFocused(false)}
      onChange={(e) => {
        setText(e.target.value);
        onChange(parseIDR(e.target.value));
      }}
      className={cx(inputClass, "num", invalid && "border-danger")}
    />
  );
}
