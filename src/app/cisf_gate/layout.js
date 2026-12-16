import "./cisf-gate.css";

export const metadata = {
  title: "Government of India — CISF Gate Management System",
  description: "Government of India — CISF Gate Display System, Chennai Port Authority",
  icons: { icon: "/cisf/cisf-logo.png" },
  // Kiosk screen with operational data: keep it out of search engines.
  robots: { index: false, follow: false },
};

export default function CisfGateLayout({ children }) {
  return children;
}
