import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Manrope } from "next/font/google";
import "./globals.css";
import { Footer, Header, Providers } from "@/components/site";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], weight: ["200", "500", "600", "700", "800"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Checkout Reality — Your Cart. Your Choice. Your Consequences.",
    template: "%s · Checkout Reality",
  },
  description:
    "Platform edukasi literasi keuangan berbasis simulasi marketplace. Belanja dengan budget virtual, pilih bayar langsung, cicilan, atau paylater, lalu lihat konsekuensinya.",
};

export const viewport: Viewport = {
  themeColor: "#FAF9F6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${manrope.variable} ${inter.variable} ${geistMono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main id="konten" className="flex-1">
          {children}
        </main>
        <Footer />
        <Providers />
      </body>
    </html>
  );
}
