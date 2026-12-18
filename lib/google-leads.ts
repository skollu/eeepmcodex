import "server-only";
import { createHmac } from "node:crypto";

export async function googleLeadCommand(action: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
  try {
    const secret = process.env.GOOGLE_LEADS_SHARED_SECRET;
    const url = new URL(process.env.GOOGLE_LEADS_SCRIPT_URL || "");
    if (!secret || secret.length < 32 || url.origin !== "https://script.google.com" ||
      !/^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) || url.search || url.hash || url.username || url.password) throw new Error();
    const sentAt = String(Date.now());
    const body = JSON.stringify({ action, data });
    const signature = createHmac("sha256", secret).update(sentAt + "\n" + body).digest("hex");
    const signal = AbortSignal.timeout(20000);
    let response = await fetch(url, { method: "POST", cache: "no-store", redirect: "manual", signal,
      headers: { "content-type": "application/json" }, body: JSON.stringify({ sentAt, body, signature }) });
    // Google ContentService redirects to a one-time content URL. Never resend the signed body.
    if ([301, 302, 303].includes(response.status)) {
      const target = new URL(response.headers.get("location") || "");
      if (target.origin !== "https://script.googleusercontent.com" || target.username || target.password) throw new Error();
      await response.body?.cancel();
      response = await fetch(target, { method: "GET", cache: "no-store", redirect: "error", signal });
    }
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (result?.ok !== true || !result.result || typeof result.result !== "object" || Array.isArray(result.result)) throw new Error();
    return result.result;
  } catch {
    // Never surface signed request bodies, credential values, Google URLs or response contents.
    throw new Error("Private Google lead service unavailable or unacknowledged");
  }
}
