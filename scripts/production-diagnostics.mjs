import { existsSync } from "node:fs";

if (existsSync(".env.local") && typeof process.loadEnvFile === "function") process.loadEnvFile(".env.local");

const checks = [
  ["Sanity project ID", "NEXT_PUBLIC_SANITY_PROJECT_ID", false],
  ["Sanity dataset", "NEXT_PUBLIC_SANITY_DATASET", false],
  ["Sanity read token", "SANITY_API_READ_TOKEN", true],
  ["Google lead connector URL", "GOOGLE_LEADS_SCRIPT_URL", true],
  ["Google lead signing secret", "GOOGLE_LEADS_SHARED_SECRET", true],
  ["Lead fingerprint secret", "LEAD_FINGERPRINT_SECRET", true],
  ["Resend API key", "RESEND_API_KEY", true],
  ["Resend sender", "RESEND_FROM_EMAIL", false],
  ["Site URL", "NEXT_PUBLIC_SITE_URL", false],
  ["GA4 measurement ID", "NEXT_PUBLIC_GA_MEASUREMENT_ID", false]
];

console.log("EEE Production Configuration Diagnostics");
console.log("No secret values are printed.\n");
console.log(process.env.LEAD_SUBMISSIONS_ENABLED === "true" ? "Lead form gate enabled: the UI is visible and the API requires private Google Sheet acknowledgement." : "Lead forms and APIs paused (safe default).");
console.log("This check does not contact Apps Script or verify its independent intake flag.");

for (const [label, key, secret] of checks) {
  const configured = Boolean(process.env[key]);
  const visibility = secret ? "server-only" : key.startsWith("NEXT_PUBLIC_") ? "public identifier" : "server";
  console.log(`${configured ? "OK" : "MISSING"} ${label} (${key}, ${visibility})`);
}

console.log("\nRequired Sanity CORS/origins:");
[
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "active local preview ports used for review",
  "Vercel preview origin",
  "https://eeepm.com",
  "https://www.eeepm.com if used"
].forEach((origin) => console.log(`- ${origin}`));
