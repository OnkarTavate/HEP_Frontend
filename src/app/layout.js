import "./globals.css";
import AppWidgets from "../components/AppWidgets";

export const metadata = {
  title: "Automated Port Access and Control System",
  description:
    "A next-generation digital logistics gateway streamlining access control, commercial fleet movement, and gate-pass security verification at Chennai Port.",
  metadataBase: new URL("https://apacs.chennaiport.gov.in"),
  keywords: [
    "Chennai Port",
    "APACS",
    "Automated Port Access and Control System",
    "Port Authority",
    "Digital Gate Pass",
    "Logistics Gateway",
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,300..900;1,14..32,300..900&family=Montserrat:ital,wght@0,300..900;1,300..900&family=Plus+Jakarta+Sans:ital,wght@0,300..800;1,300..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-full flex flex-col"
        suppressHydrationWarning
      >
        {children}
        <AppWidgets />
      </body>
    </html>
  );
}
