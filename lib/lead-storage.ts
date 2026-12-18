import "server-only";
import { createHmac } from "node:crypto";
import { googleLeadCommand } from "@/lib/google-leads";

export function leadSubmissionsEnabled() {
  return process.env.LEAD_SUBMISSIONS_ENABLED === "true";
}

export type LeadReceipt = { stored: true; leadId: string; duplicate: boolean; notificationStatus: string };
export async function writePrivateLead(document: Record<string, unknown>): Promise<LeadReceipt> {
  if (!leadSubmissionsEnabled()) throw new Error("Lead submissions are paused");
  const secret = process.env.LEAD_FINGERPRINT_SECRET;
  if (!secret || secret.length < 32) throw new Error("Lead fingerprint secret is not configured");
  const source = document.source;
  if (source !== "contact" && source !== "rental-estimate") throw new Error("Invalid source");
  const payload = Object.fromEntries(Object.entries(document).filter(([key]) => !["_type", "submittedAt", "source", "status", "internalNotes"].includes(key)).sort(([a], [b]) => a.localeCompare(b)));
  const fingerprint = createHmac("sha256", secret).update(JSON.stringify({ source, payload })).digest("hex");
  const result = await googleLeadCommand("intake", { source, payload, fingerprint });
  if (result.stored !== true || typeof result.id !== "string" || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(result.id) ||
    typeof result.duplicate !== "boolean" || !["pending", "sending", "accepted", "failed"].includes(String(result.notificationStatus))) throw new Error("Private lead storage was not acknowledged");
  return { stored: true, leadId: result.id, duplicate: result.duplicate, notificationStatus: String(result.notificationStatus) };
}

export async function claimLeadNotification(id: string) {
  const result = await googleLeadCommand("claimNotification", { id });
  if (result.token === null) return undefined;
  if (typeof result.token !== "string" || !/^[a-f0-9-]{36}$/.test(result.token)) throw new Error("Invalid notification lease");
  return result.token;
}

export async function recordLeadNotification(id: string, token: string, accepted: boolean, providerId?: string, errorCode?: string) {
  const result = await googleLeadCommand("finishNotification", { id, token, accepted, providerId: providerId || null, errorCode: errorCode || null });
  if (result.recorded !== true) throw new Error("Notification status was not acknowledged");
}
