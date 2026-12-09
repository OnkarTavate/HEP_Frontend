/**
 * HDFC CollectNow / Razorpay Embedded Hosted Checkout Integration Helper
 * Mandated for CollectNow compliance: Embedded Checkout form submission via POST
 */

const ALLOWED_ACTION_URL = "https://api.razorpay.com/v1/checkout/embedded";
let isSubmittingCheckout = false;

/**
 * Returns the configured Wallet API base URL, defaulting to the same-origin
 * Next.js proxy path `/api` so IP/remote browser clients never target their own localhost.
 */
export function getWalletApiUrl() {
  return (process.env.NEXT_PUBLIC_WALLET_API || "/api").replace(/\/+$/, "");
}

/**
 * Resolves a potentially relative API base path (e.g. `/api`) against `window.location.origin`
 * so external gateway callback/cancel URLs are always absolute.
 */
export function resolveAbsoluteApiUrl(apiBase = getWalletApiUrl()) {
  const clean = String(apiBase || "/api").replace(/\/+$/, "");
  if (clean.startsWith("/") && typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${clean}`;
  }
  return clean;
}

/**
 * Programmatically constructs and submits a hidden HTML form to the Hosted Checkout gateway.
 * Mandated by HDFC CollectNow / Razorpay Embedded Checkout:
 * Action URL: POST https://api.razorpay.com/v1/checkout/embedded
 *
 * Security Controls:
 * 1. Action URL is strictly pinned to https://api.razorpay.com/v1/checkout/embedded.
 * 2. Double-submission prevention lock.
 * 3. Input validation on mandatory fields (key_id, order_id).
 * 4. Safe DOM element creation without raw innerHTML injection.
 *
 * @param {Object} options
 * @param {string} [options.actionUrl] - Gateway URL (must strictly match allowed Razorpay endpoint)
 * @param {string} [options.method="POST"] - HTTP method (POST)
 * @param {Object} options.fields - Key-value map of form parameters
 */
export function submitHostedCheckout({ actionUrl, method = "POST", fields = {} } = {}) {
  if (typeof window === "undefined" || !document) {
    console.warn("[Hosted Checkout] Cannot submit form outside browser environment.");
    return;
  }

  // 1. Double-submission prevention lock
  if (isSubmittingCheckout) {
    console.warn("[Hosted Checkout] Checkout form submission already in progress. Ignoring duplicate request.");
    return;
  }

  // 2. Strict Action URL pinning
  const targetUrl = actionUrl || ALLOWED_ACTION_URL;
  if (targetUrl !== ALLOWED_ACTION_URL) {
    console.error(`[SECURITY ALERT] Blocked untrusted action URL for Hosted Checkout: ${targetUrl}`);
    throw new Error("Invalid checkout endpoint: Action URL must be https://api.razorpay.com/v1/checkout/embedded");
  }

  // 3. Field validation & same-origin callback URL normalization
  if (!fields || typeof fields !== "object") {
    throw new Error("Hosted checkout requires a valid fields object");
  }

  const effectiveFields = { ...fields };
  const walletApiBase = getWalletApiUrl();
  if (walletApiBase.startsWith("/") && typeof window !== "undefined" && window.location?.origin) {
    const absApiBase = resolveAbsoluteApiUrl(walletApiBase);
    const rewriteIfLocalDefault = (url, fallbackSuffix) => {
      if (!url) return `${absApiBase}${fallbackSuffix}`;
      try {
        const parsed = new URL(String(url));
        if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
          return `${absApiBase}${parsed.pathname.replace(/^\/api/, "")}${parsed.search}`;
        }
      } catch (_) {}
      return url;
    };
    effectiveFields.callback_url = rewriteIfLocalDefault(effectiveFields.callback_url, "/hosted-checkout/callback");
    effectiveFields.cancel_url = rewriteIfLocalDefault(
      effectiveFields.cancel_url,
      `/hosted-checkout/cancel?order_id=${encodeURIComponent(effectiveFields.order_id || "")}`
    );
  }

  if (!effectiveFields.key_id || (!effectiveFields.key_id.startsWith("rzp_test_") && !effectiveFields.key_id.startsWith("rzp_live_"))) {
    throw new Error("Invalid or missing Razorpay key_id in checkout fields");
  }

  if (!effectiveFields.order_id || !effectiveFields.order_id.startsWith("order_")) {
    throw new Error("Invalid or missing Razorpay order_id in checkout fields");
  }

  // Engage lock with a 15-second failsafe release
  isSubmittingCheckout = true;
  setTimeout(() => {
    isSubmittingCheckout = false;
  }, 15000);

  // 4. Construct safe DOM elements
  const form = document.createElement("form");
  form.method = (method || "POST").toUpperCase();
  form.action = targetUrl;
  form.style.display = "none";
  form.style.visibility = "hidden";

  Object.entries(effectiveFields).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = String(key);
      input.value = typeof value === "object" ? JSON.stringify(value) : String(value);
      form.appendChild(input);
    }
  });

  document.body.appendChild(form);
  form.submit();
}

/**
 * Extracts and cleans Hosted Checkout status parameters from window.location.search or URLSearchParams.
 * Treats values strictly as navigation hints (never authoritative state).
 *
 * @param {URLSearchParams|string} [params]
 * @returns {{ status: string|null, hint: string|null, orderId: string|null, referenceNo: string|null, paymentId: string|null, error: string|null }}
 */
export function parseHostedCheckoutParams(params) {
  if (typeof window === "undefined") {
    return { status: null, hint: null, orderId: null, referenceNo: null, paymentId: null, error: null };
  }

  const searchParams =
    params instanceof URLSearchParams
      ? params
      : new URLSearchParams(typeof params === "string" ? params : window.location.search);

  return {
    status: searchParams.get("status"),
    hint: searchParams.get("hint"),
    orderId: searchParams.get("orderId"),
    referenceNo: searchParams.get("referenceNo"),
    paymentId: searchParams.get("paymentId"),
    error: searchParams.get("error") ? decodeURIComponent(searchParams.get("error")) : null,
  };
}

/**
 * Safely removes query parameters from the browser address bar without reloading the page.
 */
export function cleanHostedCheckoutUrl() {
  if (typeof window !== "undefined" && window.history && window.history.replaceState) {
    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
  }
}
