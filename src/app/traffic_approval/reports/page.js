import { Suspense } from "react";
import ReportsHome from "@/components/reports/ReportsHome";
import { TRAFFIC_REPORT_SLUGS } from "@/lib/reports";

export default function TrafficReportsPage() {
  return (
    <Suspense fallback={null}>
      <ReportsHome
        portal="Traffic"
        portalHref="/traffic_approval"
        title="Reports"
        description="Pass approvals, shift performance, vehicles and gate activity for DTM / SDM officers."
        reportSlugs={TRAFFIC_REPORT_SLUGS}
        basePath="/traffic_approval/reports"
      />
    </Suspense>
  );
}
