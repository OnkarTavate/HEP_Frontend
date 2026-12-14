import { Suspense } from "react";
import ReportsHome from "@/components/reports/ReportsHome";

export default function ATMOperationalReportsPage() {
  return (
    <Suspense fallback={null}>
      <ReportsHome
        portal="ATM"
        portalHref="/atm_dashboard"
        title="Operational reports"
        description="Every APACS report: passes, approvals, gate activity, fees, security and registers."
        basePath="/atm_dashboard/operational-reports"
      />
    </Suspense>
  );
}
