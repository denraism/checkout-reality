import type { Metadata } from "next";
import { Checkout } from "@/components/checkout";

export const metadata: Metadata = { title: "Checkout simulasi" };

export default function CheckoutPage() {
  return <Checkout />;
}
