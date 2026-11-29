import { ButtonLink, Container } from "@/components/ui";

export default function NotFound() {
  return (
    <Container className="py-24 md:py-32">
      <p className="num text-[13px] text-muted">404</p>
      <h1 className="display-lg mt-3 max-w-3xl">Halaman ini tidak ada. Sama seperti diskon 90% yang katanya asli.</h1>
      <p className="mt-4 max-w-lg text-[1.05rem] text-muted">Mungkin salah ketik, atau barangnya sudah tidak ada di katalog.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/" size="lg">
          Kembali ke beranda
        </ButtonLink>
        <ButtonLink href="/marketplace" size="lg" variant="outline">
          Buka marketplace
        </ButtonLink>
      </div>
    </Container>
  );
}
