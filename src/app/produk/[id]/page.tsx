import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetail } from "@/components/product-detail";
import { ProductCard } from "@/components/product-card";
import { Container } from "@/components/ui";
import { getProduct, products } from "@/lib/data/products";
import { categoryById } from "@/lib/data/catalog";

export function generateStaticParams() {
  return products.map((p) => ({ id: p.productId }));
}

export async function generateMetadata({ params }: PageProps<"/produk/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = getProduct(id);
  if (!p) return { title: "Produk tidak ditemukan" };
  return { title: `${p.brand} ${p.productName}`, description: p.sarcasticDescription };
}

export default function ProductPage({ params }: PageProps<"/produk/[id]">) {
  return (
    <Suspense
      fallback={
        <Container className="pt-8 md:pt-12">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="aspect-square rounded-[var(--radius-frame)] bg-plate lg:col-span-7" />
            <div className="space-y-4 lg:col-span-5">
              <div className="h-4 w-32 rounded bg-plate" />
              <div className="h-12 w-3/4 rounded bg-plate" />
              <div className="h-8 w-1/2 rounded bg-plate" />
            </div>
          </div>
        </Container>
      }
    >
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = getProduct(id);
  if (!product) notFound();
  const related = products.filter((p) => p.category === product.category && p.productId !== product.productId).slice(0, 4);
  const cat = categoryById.get(product.category)!;

  return (
    <>
      <Container className="pt-8 md:pt-12">
        <ProductDetail product={product} />
      </Container>
      {related.length ? (
        <section className="mt-24 border-t border-line bg-surface py-16">
          <Container>
            <h2 className="display-sm">Masih di {cat.short}</h2>
            <p className="mt-1 text-[14px] text-muted">{cat.line}</p>
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.productId} product={p} />
              ))}
            </div>
          </Container>
        </section>
      ) : null}
    </>
  );
}
