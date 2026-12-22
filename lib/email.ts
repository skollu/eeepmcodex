import "server-only";

export type EmailResult = { accepted: boolean; providerId?: string; errorCode?: "provider_unavailable" | "provider_rejected" | "provider_unacknowledged" };

// Only accept a standard Google Sheets document URL. Strip sharing parameters,
// fragments and any extra path before including the link in a staff email.
function privateLeadsSheetUrl(value: string | undefined): string | undefined {
  try {
    const url = new URL(value?.trim() || "");
    const match = url.pathname.match(/^\/spreadsheets\/d\/([A-Za-z0-9_-]{20,})(?:\/edit)?\/?$/);
    if (url.origin === "https://docs.google.com" && !url.username && !url.password && match) {
      return `https://docs.google.com/spreadsheets/d/${match[1]}/edit`;
    }
  } catch { /* Missing or invalid configuration keeps the reference-only fallback. */ }
}

// Staff view PII in authorized private storage, not in mailbox notifications.
export async function notifyTeam(source: "rental-estimate" | "contact", leadId: string): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return { accepted: false, errorCode: "provider_unavailable" };
  const kind = source === "contact" ? "Contact Inquiry" : "Rental Estimate Request";
  const sheet = privateLeadsSheetUrl(process.env.LEADS_SHEET_URL);
  const text = [
    `A new ${kind.toLowerCase()} was saved in the private Leads sheet.`,
    "",
    sheet ? `Open the Leads sheet: ${sheet}` : "Open the private Leads sheet using your team's saved link.",
    `Search the sheet for reference: ${leadId}`,
    "Please claim the inquiry so the team knows who will reply."
  ].join("\n");
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10000),
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json", "Idempotency-Key": `eee-lead/${leadId}` },
      body: JSON.stringify({ from, to: "team@eeepm.com", subject: `New EEE ${kind}`, text })
    });
    if (!response.ok) return { accepted: false, errorCode: "provider_rejected" };
    const result = await response.json();
    return typeof result?.id === "string" && result.id.length > 0
      ? { accepted: true, providerId: result.id }
      : { accepted: false, errorCode: "provider_unacknowledged" };
  } catch { return { accepted: false, errorCode: "provider_unavailable" }; }
}
