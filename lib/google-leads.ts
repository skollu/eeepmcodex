import "server-only";
import { createHmac } from "node:crypto";

// Safe, secret-free diagnostics. Only fixed labels, HTTP status codes and bare hostnames are logged.
// Never log URLs, paths, query strings, shared secrets, signatures, redirect tokens or lead payloads.
const KNOWN_ACTIONS = new Set(["rateLimit", "intake", "claimNotification", "finishNotification"]);
const SAFE_CONFIG_REASONS = new Set(["config_url_missing", "config_url_invalid", "config_secret_missing_or_short", "config_url_rejected"]);

class ConnectorFailure extends Error {
  constructor(readonly reason: string, readonly detail: { status?: number; redirectHost?: string } = {}) {
    super(reason);
  }
}

function safeHost(value: string) {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return /^[a-z0-9.-]{1,253}$/.test(host) ? host : "unparseable";
  } catch {
    return "unparseable";
  }
}

function safeErrorName(error: unknown) {
  const name = error instanceof Error ? error.name : typeof error;
  return /^[A-Za-z]{1,40}$/.test(name) ? name : "unknown";
}

function logFailure(action: string, reason: string, detail: Record<string, string | number> = {}) {
  console.error("Google lead connector failed", {
    action: KNOWN_ACTIONS.has(action) ? action : "unknown",
    reason,
    ...detail
  });
}

export async function googleLeadCommand(action: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
  let stage = "request";
  try {
    const secret = process.env.GOOGLE_LEADS_SHARED_SECRET;
    const configuredUrl = process.env.GOOGLE_LEADS_SCRIPT_URL || "";
    if (!configuredUrl) throw new ConnectorFailure("config_url_missing");
    let url: URL;
    try { url = new URL(configuredUrl); } catch { throw new ConnectorFailure("config_url_invalid"); }
    if (!secret || secret.length < 32) throw new ConnectorFailure("config_secret_missing_or_short");
    if (url.origin !== "https://script.google.com" ||
      !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) || url.search || url.hash || url.username || url.password) throw new ConnectorFailure("config_url_rejected");
    const sentAt = String(Date.now());
    const body = JSON.stringify({ action, data });
    const signature = createHmac("sha256", secret).update(sentAt + "\n" + body).digest("hex");
    const signal = AbortSignal.timeout(20000);
    let response = await fetch(url, { method: "POST", cache: "no-store", redirect: "manual", signal,
      headers: { "content-type": "application/json" }, body: JSON.stringify({ sentAt, body, signature }) });
    // Google ContentService redirects to a one-time content URL. Never resend the signed body.
    if ([301, 302, 303].includes(response.status)) {
      stage = "redirect";
      const location = response.headers.get("location") || "";
      let target: URL;
      try { target = new URL(location); } catch { throw new ConnectorFailure("redirect_location_invalid", { status: response.status }); }
      if (target.origin !== "https://script.googleusercontent.com" || target.username || target.password) {
        throw new ConnectorFailure("redirect_host_rejected", { status: response.status, redirectHost: safeHost(location) });
      }
      await response.body?.cancel();
      response = await fetch(target, { method: "GET", cache: "no-store", redirect: "error", signal });
    }
    stage = "response";
    if (!response.ok) throw new ConnectorFailure("http_error", { status: response.status });
    let result: { ok?: unknown; result?: unknown } | null;
    try { result = await response.json(); } catch (error) {
      if (signal.aborted) throw error;
      throw new ConnectorFailure("response_not_json", { status: response.status });
    }
    if (result?.ok !== true || !result.result || typeof result.result !== "object" || Array.isArray(result.result)) {
      throw new ConnectorFailure("response_unacknowledged", { status: response.status });
    }
    return result.result as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ConnectorFailure) {
      const detail: Record<string, string | number> = { ...error.detail };
      if (SAFE_CONFIG_REASONS.has(error.reason) && error.reason !== "config_secret_missing_or_short") {
        detail.configuredHost = safeHost(process.env.GOOGLE_LEADS_SCRIPT_URL || "");
      }
      logFailure(action, error.reason, detail);
    } else {
      logFailure(action, stage === "redirect" ? "redirect_fetch_failed" : "network_error", { errorName: safeErrorName(error) });
    }
    // Never surface signed request bodies, credential values, Google URLs or response contents.
    throw new Error("Private Google lead service unavailable or unacknowledged");
  }
}
