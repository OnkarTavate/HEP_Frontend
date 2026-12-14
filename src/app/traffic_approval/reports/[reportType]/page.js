import { Suspense } from "react";
import { notFound } from "next/navigation";
import ReportViewer from "@/components/reports/ReportViewer";
import { TRAFFIC_REPORT_SLUGS } from "@/lib/reports";

export default async function TrafficReportPage({ params }) {
  const { reportType } = await params;
  if (!TRAFFIC_REPORT_SLUGS.includes(reportType)) notFound();
  return (
    <Suspense fallback={null}>
      <ReportViewer slug={reportType} basePath="/traffic_approval/reports" />
    </Suspense>
  );
}
