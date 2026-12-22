import { NextResponse } from "next/server";
import { notifyLead, requireFields, sanitize, storeLead, validEmail } from "@/lib/forms";
import { checkRateLimit } from "@/lib/rate-limit";
import { leadSubmissionsEnabled } from "@/lib/lead-storage";

export async function POST(request: Request) {
  if (!leadSubmissionsEnabled()) return NextResponse.json({ error: "Online submissions are temporarily paused. Please call or email EEE." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  const ip = request.headers.get("x-forwarded-for") || "local";
  const rateLimit = await checkRateLimit(`rental:${ip}`, 5, 60);
  if (rateLimit.available === false) return NextResponse.json({ error: "Online submissions are temporarily unavailable. Please call or email EEE." }, { status: 503 });
  if (!rateLimit.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  let formData: FormData;
  try { formData = await request.formData(); }
  catch { return NextResponse.json({ error: "Invalid submission" }, { status: 400 }); }
  if (sanitize(formData.get("company"))) return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
  // The hosted connector still expects these three fields. Store an explicit
  // unknown instead of silently assuming a property type, status or timeline.
  const notProvided = "Not provided";
  const payload = {
    ownerName: sanitize(formData.get("ownerName")),
    firstName: sanitize(formData.get("firstName")),
    lastName: sanitize(formData.get("lastName")),
    email: sanitize(formData.get("email")),
    phone: sanitize(formData.get("phone")),
    propertyAddress: sanitize(formData.get("propertyAddress")),
    city: sanitize(formData.get("city")),
    propertyType: sanitize(formData.get("propertyType")) || notProvided,
    bedrooms: sanitize(formData.get("bedrooms")),
    bathrooms: sanitize(formData.get("bathrooms")),
    currentPropertyStatus: sanitize(formData.get("currentPropertyStatus")) || notProvided,
    currentlyRented: sanitize(formData.get("currentlyRented")),
    currentPropertyManager: sanitize(formData.get("currentPropertyManager")),
    currentMonthlyRent: sanitize(formData.get("currentMonthlyRent")),
    managementStartTimeframe: sanitize(formData.get("managementStartTimeframe")) || notProvided,
    message: sanitize(formData.get("message")),
    consent: formData.get("consent") === "on"
  };
  const missing = requireFields(payload, ["ownerName", "email", "phone", "propertyAddress"]);
  if (missing.length || !payload.consent) return NextResponse.json({ error: "Missing required fields", missing }, { status: 400 });
  if (!validEmail(payload.email)) return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });

  let stored;
  try {
    stored = await storeLead("rental-estimate", payload);
  } catch {
    console.error("Rental lead storage failed; submission not accepted.");
    return NextResponse.json({ error: "We could not confirm your submission was saved. Please call or email EEE before trying again." }, { status: 503 });
  }
  const notificationStatus = await notifyLead("rental-estimate", stored);

  return NextResponse.json({ ok: true, stored: stored.stored, notificationStatus });
}
