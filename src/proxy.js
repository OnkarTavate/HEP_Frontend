import { NextResponse } from "next/server";

/**
 * Host-based routing for the CISF Gate display subdomain.
 *
 * The CISF gate screen lives at /cisf_gate in this app. When a request arrives on one of the
 * CISF hosts (env CISF_GATE_HOSTS, comma-separated, e.g. "cisf.chennaiport.gov.in"):
 *   - "/"            → served from /cisf_gate (the URL bar stays "/")
 *   - "/cisf_gate"   → served as-is
 *   - anything else  → 404, so the rest of APACS (admin, dashboards, login…) is NOT reachable
 *                      through the CISF subdomain.
 * Requests on any other host (the main APACS domain) pass through untouched.
 *
 * Local testing: http://cisf.localhost:3001 (cisf.localhost is always included).
 * See docs/CISF_GATE_DEPLOYMENT.md.
 */

const CISF_HOSTS = new Set(
  ["cisf.localhost", ...(process.env.CISF_GATE_HOSTS || "").split(",")]
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean),
);

function requestHost(request) {
  // nginx/Apache must forward the original Host (nginx: proxy_set_header Host $host;
  // Apache: ProxyPreserveHost On). Host is preferred because X-Forwarded-Host can be supplied
  // by the client and some proxies append to it instead of replacing it.
  const raw = request.headers.get("host") || request.headers.get("x-forwarded-host") || "";
  return raw.split(",")[0].trim().split(":")[0].toLowerCase();
}

export function proxy(request) {
  if (!CISF_HOSTS.has(requestHost(request))) return NextResponse.next();

  const { pathname } = request.nextUrl;
  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/cisf_gate";
    return NextResponse.rewrite(url);
  }
  if (pathname === "/cisf_gate") return NextResponse.next();

  return new NextResponse("Not found", { status: 404, headers: { "content-type": "text/plain" } });
}

export const config = {
  // Skip Next internals and the CISF static images; everything else is checked by host.
  matcher: ["/((?!_next/static|_next/image|cisf/|favicon.ico|robots.txt).*)"],
};
