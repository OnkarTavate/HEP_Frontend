import "../cisf_gate/cisf-gate.css";

export const metadata = {
  title: "Government of India — CISF Gate Display (TV)",
  description: "Government of India — CISF Gate Display System, Chennai Port Authority — read-only TV signage screen.",
  icons: { icon: "/cisf/cisf-logo.png" },
  // Kiosk screen with operational data: keep it out of search engines.
  robots: { index: false, follow: false },
};

export default function CisfGateTvLayout({ children }) {
  return children;
}
