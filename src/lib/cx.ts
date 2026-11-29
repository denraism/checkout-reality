/** Joins class names, skipping falsy values. Safe to call from server and client components. */
export const cx = (...xs: (string | false | null | undefined)[]) => xs.filter(Boolean).join(" ");
