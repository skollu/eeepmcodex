import "server-only";
import { createHmac } from "node:crypto";
import { googleLeadCommand } from "@/lib/google-leads";

type RateLimitResult = { allowed: boolean; remaining: number; available: boolean; provider: "google" | "unavailable" };
export async function checkRateLimit(key: string, limit = 5, windowSeconds = 60): Promise<RateLimitResult> {
  const unavailable: RateLimitResult = { allowed: false, remaining: 0, available: false, provider: "unavailable" };
  const secret = process.env.LEAD_FINGERPRINT_SECRET;
  if (!secret || secret.length < 32) return unavailable;
  try {
    const hashedKey = createHmac("sha256", secret).update("rate:" + key).digest("hex");
    const result = await googleLeadCommand("rateLimit", { key: hashedKey, limit, windowSeconds });
    if (typeof result.allowed !== "boolean" || !Number.isInteger(result.remaining) || Number(result.remaining) < 0 || Number(result.remaining) > limit) throw new Error();
    return { allowed: result.allowed, remaining: Number(result.remaining), available: true, provider: "google" };
  } catch {
    console.error("Private lead rate limiter unavailable.");
    return unavailable;
  }
}
