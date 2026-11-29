import type { Metadata } from "next";
import { ReportView } from "@/components/report";

export const metadata: Metadata = { title: "Laporan kenyataan" };

export default function ReportPage() {
  return <ReportView />;
}
