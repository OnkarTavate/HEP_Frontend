import { Suspense } from "react";
import { notFound } from "next/navigation";
import ReportViewer from "@/components/reports/ReportViewer";
import { getReport } from "@/lib/reports";

export default async function ATMReportPage({ params }) {
  const { reportType } = await params;
  if (!getReport(reportType)) notFound();
  return (
    <Suspense fallback={null}>
      <ReportViewer slug={reportType} basePath="/atm_dashboard/operational-reports" />
    </Suspense>
  );
}
