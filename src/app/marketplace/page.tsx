import type { Metadata } from "next";
import { Suspense } from "react";
import { Marketplace } from "@/components/marketplace";
import { Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "Flex Marketplace",
  description: "88 produk incaran anak muda Indonesia dengan harga referensi yang bisa dicek sumbernya.",
};

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <Container className="py-16">
          <p className="display-lg">Flex Marketplace</p>
          <p className="mt-3 text-muted">Menyiapkan godaan…</p>
        </Container>
      }
    >
      <Marketplace />
    </Suspense>
  );
}
