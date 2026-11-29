import type { Metadata } from "next";
import { Suspense } from "react";
import { IdentityStudio } from "@/components/identity";

export const metadata: Metadata = { title: "Kartu Calon Sultan" };

export default function CardPage() {
  return (
    <Suspense fallback={null}>
      <IdentityStudio />
    </Suspense>
  );
}
