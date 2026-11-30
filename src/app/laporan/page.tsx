import type { Metadata } from "next";
import { ReportView } from "@/components/report";

export const metadata: Metadata = { title: "Financial Reality Check" };

export default function ReportPage() {
  return <ReportView />;
}
