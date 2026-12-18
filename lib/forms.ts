import { notifyTeam } from "@/lib/email";
import { writePrivateLead, claimLeadNotification, recordLeadNotification, type LeadReceipt } from "@/lib/lead-storage";

export type LeadPayload = Record<string, string | boolean>;

export function sanitize(value: FormDataEntryValue | null) {
  return String(value || "").replace(/[<>]/g, "").trim().slice(0, 2000);
}

export function requireFields(payload: Record<string, unknown>, fields: string[]) {
  return fields.filter((field) => typeof payload[field] !== "string" || !payload[field]);
}

export function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function notifyLead(source: "rental-estimate" | "contact", receipt: LeadReceipt) {
  if (receipt.notificationStatus === "accepted") return "accepted";
  try {
    const token = await claimLeadNotification(receipt.leadId);
    if (!token) return "pending";
    const email = await notifyTeam(source, receipt.leadId);
    await recordLeadNotification(receipt.leadId, token, email.accepted, email.providerId, email.errorCode);
    return email.accepted ? "accepted" : "failed";
  } catch {
    // Pending/sending state was already persisted; never roll back the saved lead.
    console.error("Lead notification requires staff follow-up.");
    return "pending";
  }
}

export async function storeLead(source: "rental-estimate" | "contact", payload: LeadPayload) {
  const document = {
    _type: "leadSubmission",
    source,
    submittedAt: new Date().toISOString(),
    status: "New",
    internalNotes: "",
    ownerName: String(payload.ownerName || [payload.firstName, payload.lastName].filter(Boolean).join(" ")).trim(),
    email: String(payload.email || ""),
    phone: String(payload.phone || ""),
    propertyAddress: String(payload.propertyAddress || ""),
    city: String(payload.city || ""),
    propertyType: String(payload.propertyType || ""),
    bedrooms: String(payload.bedrooms || ""),
    bathrooms: String(payload.bathrooms || ""),
    currentPropertyStatus: String(payload.currentPropertyStatus || ""),
    currentlyRented: String(payload.currentlyRented || ""),
    currentMonthlyRent: String(payload.currentMonthlyRent || ""),
    managementStartTimeframe: String(payload.managementStartTimeframe || ""),
    reason: String(payload.reason || ""),
    message: String(payload.message || ""),
    consent: Boolean(payload.consent)
  };

  return writePrivateLead(document);
}
