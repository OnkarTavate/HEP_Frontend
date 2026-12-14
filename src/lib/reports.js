// Static catalogue of reports (titles for instant render). Columns, filters and
// access rules come from the API: GET /api/reports/:slug/meta and /catalog.
export const REPORT_CATEGORIES = ["Passes", "Gate", "Cargo", "Finance", "Security", "Masters"];

export const reports = [
  {
    slug: "all-pass-issuance-report",
    title: "All Pass Issuance Report",
    category: "Passes",
    description: "Every person, driver and vehicle pass — regular and vendor — with holder, company, approval and QR details.",
  },
  {
    slug: "type-of-pass-issued",
    title: "Type of Pass Issued",
    category: "Passes",
    description: "Pass issuance by holder type (person, driver, vehicle) and request type.",
  },
  {
    slug: "pass-approval-report",
    title: "Pass Approval Report",
    category: "Passes",
    description: "Approval status across pass requests, with the approving officer.",
  },
  {
    slug: "shift-wise-approval-rejection",
    title: "Shift-wise Daily Approval and Rejection Report",
    category: "Passes",
    description: "Approvals and rejections per officer, per day and per shift.",
  },
  {
    slug: "bulk-pass-report",
    title: "Bulk Pass Report",
    category: "Passes",
    description: "Members of bulk pass batches with approval status and approver.",
  },
  {
    slug: "vvip-pass-report",
    title: "VVIP Pass Report",
    category: "Passes",
    description: "VVIP visits with guests, vehicles, department, purpose and approval.",
  },
  {
    slug: "card-inventory-summary",
    title: "QR Pass Inventory Summary",
    category: "Passes",
    description: "Issued, pending and revoked QR passes by holder type and source.",
  },
  {
    slug: "gate-wise-in-out-summary",
    title: "Gate-wise Verification Summary",
    category: "Gate",
    description: "Passed, failed and pending verifications at each gate.",
  },
  {
    slug: "gate-lane-wise-in-out-summary",
    title: "Gate Lane-wise Verification Summary",
    category: "Gate",
    description: "Verification outcomes for every lane of every gate.",
  },
  {
    slug: "material-movement-report",
    title: "Material Movement Report",
    category: "Gate",
    description: "Material passes moving in and out, with items, weight and pieces.",
  },
  {
    slug: "weighbridge-report",
    title: "Weighbridge Report",
    category: "Cargo",
    description: "Every weighbridge ticket: vehicle, cargo, client, and gross, tare and net weight.",
  },
  {
    slug: "weighbridge-summary",
    title: "Weighbridge Summary",
    category: "Cargo",
    description: "Total weighments and tonnes by weighbridge, client, cargo, vehicle, day or month.",
  },
  {
    slug: "container-movement-report",
    title: "Container Movement Report",
    category: "Cargo",
    description: "Every container through the terminal gates: trailer, shipping line, gate-in, gate-out and time inside.",
  },
  {
    slug: "container-movement-summary",
    title: "Container Movement Summary",
    category: "Cargo",
    description: "Container and TEU totals by shipping line, terminal, destination, size, day or month.",
  },
  {
    slug: "revenue-report",
    title: "Revenue Report",
    category: "Finance",
    description: "Pass revenue with totals, grouped by day, month, company, duration or payment type.",
  },
  {
    slug: "card-penalty-report",
    title: "Pass Penalty Report",
    category: "Finance",
    description: "Blacklist penalties and overstay charges — levied, collected and outstanding.",
  },
  {
    slug: "blacklisting-report",
    title: "Blacklisting Report",
    category: "Security",
    description: "Blacklist and un-blacklist actions with who acted and when.",
  },
  {
    slug: "registered-users",
    title: "Registered Users",
    category: "Masters",
    description: "Registered company accounts with type, contact and approval status.",
  },
  {
    slug: "vehicle-master",
    title: "Vehicle Report",
    category: "Masters",
    description: "Vehicles with type, company, insurance and RC validity, and the RC copy.",
  },
];

export const getReport = (slug) => reports.find((report) => report.slug === slug);

/** Reports available to Traffic Department officers (mirrors authorizeReports on the API). */
export const TRAFFIC_REPORT_SLUGS = [
  "all-pass-issuance-report",
  "pass-approval-report",
  "shift-wise-approval-rejection",
  "vehicle-master",
  "bulk-pass-report",
  "material-movement-report",
  "blacklisting-report",
  "gate-wise-in-out-summary",
  "gate-lane-wise-in-out-summary",
  "weighbridge-report",
  "weighbridge-summary",
  "container-movement-report",
  "container-movement-summary",
];

export const RECENT_REPORTS_KEY = "reports-recently-used-v1";

export function readRecentReports() {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_REPORTS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((s) => getReport(s)) : [];
  } catch {
    return [];
  }
}

export function rememberReport(slug) {
  if (typeof window === "undefined" || !getReport(slug)) return;
  const next = [slug, ...readRecentReports().filter((s) => s !== slug)].slice(0, 4);
  localStorage.setItem(RECENT_REPORTS_KEY, JSON.stringify(next));
}

/** Landing-page sections, in plain words. */
export const CATEGORY_INFO = {
  Passes: { title: "Passes & approvals", blurb: "Who got a pass, who approved it, and how each shift performed." },
  Gate: { title: "Gate & movement", blurb: "What happened at the gates: verifications, and material moving in and out." },
  Cargo: { title: "Cargo & weighbridge", blurb: "Vehicles weighed, tonnes handled, and containers through the terminal gates." },
  Finance: { title: "Fees & penalties", blurb: "Money collected for passes, and penalties levied, paid and outstanding." },
  Security: { title: "Security", blurb: "Blacklist actions on people, drivers, vehicles and companies." },
  Masters: { title: "Registers", blurb: "Registered companies and vehicles, with document validity." },
};

export const STARRED_REPORTS_KEY = "reports-starred-v1";
