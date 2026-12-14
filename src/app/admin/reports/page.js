import { Suspense } from "react";
import ReportsHome from "@/components/reports/ReportsHome";

export default function ReportsPage() {
  return (
    <Suspense fallback={null}>
      <ReportsHome
        portal="Admin"
        portalHref="/admin"
        title="Reports"
        description="Passes, approvals, gate activity, fees and registers across Chennai Port — filter, export and print."
        basePath="/admin/reports"
      />
    </Suspense>
  );
}
