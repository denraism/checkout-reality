import type { Metadata } from "next";
import { ReportView } from "@/components/report";

export const metadata: Metadata = { title: "Hasil simulasi" };

export default function ReportPage() {
  return <ReportView />;
}
