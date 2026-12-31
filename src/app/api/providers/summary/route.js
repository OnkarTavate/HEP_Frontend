/**
 * Forwards to the external providers telemetry service (port 7000, not part of this repo).
 *
 * This route takes precedence over the /api/providers rewrite in next.config.mjs. A rewrite
 * dumps an AggregateError stack on every dashboard poll when that service is not running;
 * here it becomes a 503, which the admin dashboard shows as "Unable to reach providers
 * telemetry service".
 */
export const dynamic = "force-dynamic";

const BASE_URL = `http://${process.env.BACKEND_HOST || "localhost"}:7000`;
const TIMEOUT_MS = 30000;
const FORWARDED_HEADERS = ["authorization", "cookie", "x-forwarded-for", "user-agent"];

let reportedDown = false;

export async function GET(request) {
  const headers = new Headers({ accept: "application/json" });
  for (const name of FORWARDED_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await fetch(`${BASE_URL}/api/providers/summary${request.nextUrl.search}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = await upstream.arrayBuffer();
    reportedDown = false;
    return new Response(body, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") || "application/json",
        "cache-control": "no-store",
      },
    });
  } catch (err) {
    // Log once per outage, not once per poll.
    if (!reportedDown) {
      reportedDown = true;
      console.warn(
        `[providers] telemetry service unavailable at ${BASE_URL} (${err.cause?.code || err.name})`,
      );
    }
    return Response.json(
      { success: false, error: "Providers telemetry service is unavailable" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
