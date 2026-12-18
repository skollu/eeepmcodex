import "server-only";

export type EmailResult = { accepted: boolean; providerId?: string; errorCode?: "provider_unavailable" | "provider_rejected" | "provider_unacknowledged" };

// Staff view PII in authorized private storage, not in mailbox notifications.
export async function notifyTeam(source: "rental-estimate" | "contact", leadId: string): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) return { accepted: false, errorCode: "provider_unavailable" };
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10000),
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json", "Idempotency-Key": `eee-lead/${leadId}` },
      body: JSON.stringify({ from, to: "team@eeepm.com", subject: `New EEE ${source === "contact" ? "Contact" : "Rental Estimate"} Submission`,
        text: `A ${source} submission was saved securely. Reference: ${leadId}. Authorized staff can review it in private lead storage. No personal details are included in this notification.` })
    });
    if (!response.ok) return { accepted: false, errorCode: "provider_rejected" };
    const result = await response.json();
    return typeof result?.id === "string" && result.id.length > 0
      ? { accepted: true, providerId: result.id }
      : { accepted: false, errorCode: "provider_unacknowledged" };
  } catch { return { accepted: false, errorCode: "provider_unavailable" }; }
}
