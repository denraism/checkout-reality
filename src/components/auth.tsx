"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import { hashPassword, useAccount, useHydrated } from "@/lib/store";
import { Button, Container, cx, inputClass } from "./ui";
import { SultanCard, sultanTitles } from "./identity";
import { FlowSteps } from "./flow-steps";

const USERNAME_RE = /^[a-z0-9._]{3,20}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function PasswordInput({
  id,
  value,
  onChange,
  onBlur,
  invalid,
  autoComplete,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  autoComplete: string;
  describedBy?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder="Minimal 8 karakter"
        className={cx(inputClass, "pr-24", invalid && "border-danger")}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute right-1 top-1 flex h-9 items-center gap-1.5 rounded px-2.5 text-[12.5px] font-semibold text-muted hover:text-ink"
        aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        {show ? "Sembunyikan" : "Lihat"}
      </button>
    </div>
  );
}

function passwordStrength(pw: string): { score: number; label: string } {
  if (!pw) return { score: 0, label: "" };
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/\d/.test(pw) && /[a-zA-Z]/.test(pw)) s++;
  if (/[^a-zA-Z0-9]/.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw))) s++;
  if (pw.length < 8) s = Math.min(s, 1);
  return { score: s, label: ["Terlalu lemah", "Lemah", "Cukup", "Kuat", "Sangat kuat"][s] };
}

function StrengthMeter({ password }: { password: string }) {
  const { score, label } = passwordStrength(password);
  if (!password) return null;
  const tone = score <= 1 ? "bg-danger" : score === 2 ? "bg-warning" : "bg-success";
  return (
    <div className="mt-2 flex items-center gap-3" aria-live="polite">
      <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cx("h-1.5 rounded-full", i < Math.max(score, 1) ? tone : "bg-line")} />
        ))}
      </div>
      <span className="w-24 text-right text-[12px] text-muted">{label}</span>
    </div>
  );
}

function FieldRow({ label, htmlFor, error, ok, hint, children }: { label: string; htmlFor: string; error?: string; ok?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="flex items-center justify-between text-[14px] font-semibold">
        {label}
        {ok ? <Check className="h-4 w-4 text-success" aria-label="Sudah benar" /> : null}
      </label>
      <div className="mt-2">{children}</div>
      {error ? (
        <p className="mt-1.5 text-[12.5px] text-danger" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12.5px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function useStartDemo() {
  const register = useAccount((s) => s.register);
  const router = useRouter();
  return () => {
    const username = `tamu.${Math.floor(1000 + Math.random() * 9000)}`;
    register({ username, email: "", passHash: "", createdAt: Date.now() });
    router.push("/kartu?baru=1");
  };
}

export function RegisterForm() {
  const ready = useHydrated();
  const accounts = useAccount((s) => s.accounts);
  const register = useAccount((s) => s.register);
  const router = useRouter();
  const startDemo = useStartDemo();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [touched, setTouched] = useState({ username: false, email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const username = form.username.trim();
  const errors = {
    username: !username
      ? "Isi username dulu."
      : !USERNAME_RE.test(username)
        ? "Pakai 3–20 karakter: huruf kecil, angka, titik, atau garis bawah."
        : ready && accounts.some((a) => a.username === username)
          ? "Username ini sudah dipakai di browser ini. Coba yang lain."
          : "",
    email: form.email.trim() && !EMAIL_RE.test(form.email.trim()) ? "Format email belum benar, contoh: nama@email.com." : "",
    password: form.password.length < 8 ? "Password minimal 8 karakter." : "",
  };
  const valid = !Object.values(errors).some(Boolean);
  const show = (k: keyof typeof errors) => ((touched[k] || submitted) && errors[k] ? errors[k] : "");
  const ok = (k: keyof typeof errors) => (touched[k] || submitted) && !errors[k] && Boolean(form[k]);
  const blur = (k: keyof typeof touched) => () => setTouched((t) => ({ ...t, [k]: true }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!valid || busy) return;
    setBusy(true);
    try {
      const passHash = await hashPassword(username, form.password);
      register({ username, email: form.email.trim(), passHash, createdAt: Date.now() });
      router.push("/kartu?baru=1");
    } catch {
      setBusy(false);
    }
  };

  const preview = {
    displayName: username || "username.kamu",
    nickname: "",
    avatar: 5,
    title: sultanTitles[0],
    memberNo: "CR-2026-••••-••••",
  };

  return (
    <Container className="grid gap-12 py-10 md:py-16 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <FlowSteps current={0} />
        <h1 className="display-lg mt-8">Daftar dulu, belanja kemudian.</h1>
        <p className="mt-3 text-[1.02rem] text-muted">Cuma butuh satu menit. Akunnya hanya tersimpan di browsermu.</p>

        <form onSubmit={onSubmit} noValidate className="mt-9 space-y-6">
          <FieldRow label="Username" htmlFor="username" error={show("username")} ok={ok("username")} hint="Muncul di kartu identitas digitalmu.">
            <input
              id="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/\s/g, "") })}
              onBlur={blur("username")}
              aria-invalid={Boolean(show("username")) || undefined}
              className={cx(inputClass, show("username") && "border-danger")}
              placeholder="Contoh: raja.diskon"
            />
          </FieldRow>
          <FieldRow label="Email (opsional)" htmlFor="email" error={show("email")} ok={ok("email")} hint="Tidak akan dikirimi apa pun.">
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              onBlur={blur("email")}
              aria-invalid={Boolean(show("email")) || undefined}
              className={cx(inputClass, show("email") && "border-danger")}
              placeholder="Contoh: nama@email.com"
            />
          </FieldRow>
          <FieldRow label="Password" htmlFor="password" error={show("password")} ok={ok("password")}>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              value={form.password}
              invalid={Boolean(show("password"))}
              onChange={(v) => setForm({ ...form, password: v })}
              onBlur={blur("password")}
            />
            <StrengthMeter password={form.password} />
          </FieldRow>
          <Button type="submit" variant="accent" size="lg" className="w-full tracking-[0.02em]" disabled={busy}>
            {busy ? "Menyiapkan…" : "Mulai Simulasi"}
          </Button>
        </form>

        <div className="mt-6 flex items-center gap-3 text-[12px] text-muted" aria-hidden>
          <span className="h-px flex-1 bg-line" />
          atau
          <span className="h-px flex-1 bg-line" />
        </div>
        <Button variant="outline" size="lg" className="mt-6 w-full" onClick={startDemo}>
          Coba dulu tanpa daftar
        </Button>
        <p className="mt-5 text-center text-[14px] text-muted">
          Sudah punya akun?{" "}
          <Link href="/masuk" className="link-underline text-ink">
            Login
          </Link>
        </p>
      </div>

      <aside className="lg:col-span-6 lg:col-start-7">
        <div className="lg:sticky lg:top-24">
          <p className="text-[13px] font-semibold">Ini yang kamu dapat setelah daftar</p>
          <div className="mt-4 rotate-[-1.5deg]">
            <SultanCard username={username || "username.kamu"} card={preview} />
          </div>
          <ul className="mt-8 space-y-2 text-[14px] text-muted">
            <li>Kartu identitas digital fiktif yang bisa kamu bagikan.</li>
            <li>Tidak ada KTP, NIK, atau data bank yang diminta.</li>
            <li>Password disimpan sebagai hash di browsermu, bukan teks asli.</li>
          </ul>
        </div>
      </aside>
    </Container>
  );
}

export function LoginForm() {
  const accounts = useAccount((s) => s.accounts);
  const login = useAccount((s) => s.login);
  const router = useRouter();
  const startDemo = useStartDemo();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const username = form.username.trim().toLowerCase();
    if (!username || !form.password) {
      setError("Isi username dan password.");
      return;
    }
    setBusy(true);
    const account = accounts.find((a) => a.username === username);
    const hash = await hashPassword(username, form.password);
    setBusy(false);
    if (!account || !account.passHash || account.passHash !== hash) {
      setError("Username atau password belum cocok dengan akun di browser ini.");
      return;
    }
    login(username);
    router.push("/marketplace");
  };

  return (
    <Container className="grid gap-12 py-10 md:py-16 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <h1 className="display-lg">Login</h1>
        <p className="mt-3 text-[1.02rem] text-muted">Selamat datang lagi. Keranjangmu masih ingat kamu.</p>
        <form onSubmit={onSubmit} noValidate className="mt-9 space-y-6">
          <FieldRow label="Username" htmlFor="l-username">
            <input
              id="l-username"
              autoComplete="username"
              autoCapitalize="none"
              value={form.username}
              onChange={(e) => {
                setError("");
                setForm({ ...form, username: e.target.value });
              }}
              className={inputClass}
            />
          </FieldRow>
          <FieldRow label="Password" htmlFor="l-password">
            <PasswordInput
              id="l-password"
              autoComplete="current-password"
              value={form.password}
              onChange={(v) => {
                setError("");
                setForm({ ...form, password: v });
              }}
            />
          </FieldRow>
          {error ? (
            <p className="text-[13px] text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Memeriksa…" : "Login"}
          </Button>
        </form>
        <Button variant="outline" size="lg" className="mt-4 w-full" onClick={startDemo}>
          Coba dulu tanpa daftar
        </Button>
        <p className="mt-5 text-center text-[14px] text-muted">
          Belum punya akun?{" "}
          <Link href="/daftar" className="link-underline text-ink">
            Register
          </Link>
        </p>
      </div>
      <aside className="text-[14px] leading-relaxed text-muted lg:col-span-5 lg:col-start-8 lg:pt-24">
        <p>Akun di sini hanya tersimpan di browser yang kamu pakai saat daftar.</p>
        <p className="mt-2">Lupa password? Kami juga tidak bisa melihatnya. Daftar saja dengan username baru.</p>
      </aside>
    </Container>
  );
}
