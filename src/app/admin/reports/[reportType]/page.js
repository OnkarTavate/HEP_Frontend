import { Suspense } from "react";
import { notFound } from "next/navigation";
import ReportViewer from "@/components/reports/ReportViewer";
import { getReport } from "@/lib/reports";

export async function generateMetadata({ params }) {
  const { reportType } = await params;
  const report = getReport(reportType);
  return { title: report ? `${report.title} · Reports · APACS` : "Reports · APACS" };
}

export default async function AdminReportPage({ params }) {
  const { reportType } = await params;
  if (!getReport(reportType)) notFound();
  return (
    <Suspense fallback={null}>
      <ReportViewer slug={reportType} basePath="/admin/reports" />
    </Suspense>
  );
}
