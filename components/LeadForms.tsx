"use client";

import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { useSiteData } from "@/components/SiteSettingsProvider";

type Status = "idle" | "submitting" | "success" | "error";

function Field({ label, name, type = "text", required = false, autoComplete }: { label: string; name: string; type?: string; required?: boolean; autoComplete?: string }) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-brand-ink">
      {label}
      <input className="min-h-12 rounded-md border border-brand-line bg-brand-linen px-3 text-base font-normal text-brand-ink shadow-inner shadow-brand-line/20 placeholder:text-brand-muted focus:border-brand-forest" name={name} type={type} required={required} autoComplete={autoComplete} />
    </label>
  );
}

function SelectField({ label, name, options, placeholder }: { label: string; name: string; options: string[]; placeholder?: string }) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-brand-ink">
      {label}
      <select className="min-h-12 rounded-md border border-brand-line bg-brand-linen px-3 text-base font-normal text-brand-ink shadow-inner shadow-brand-line/20 focus:border-brand-forest" name={name}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
  );
}

export function LeadForm({ kind, enabled = false }: { kind: "rental-estimate" | "contact"; enabled?: boolean }) {
  const { settings } = useSiteData();
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const isRental = kind === "rental-estimate";
  const privacyId = `lead-${kind}-privacy`;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabled || status === "submitting") return;
    setStatus("submitting");
    setErrorMessage("");
    if (isRental) trackEvent("rental_estimate_started");
    const form = event.currentTarget;
    try {
      const response = await fetch(`/api/${kind}`, { method: "POST", body: new FormData(form) });
      const payload = await response.json().catch(() => null);
      if (response.ok && payload?.ok === true && payload?.stored === true) {
        setStatus("success");
        trackEvent(isRental ? "rental_estimate_submitted" : "contact_form_submitted");
        if (isRental) window.location.href = "/thank-you/rental-estimate";
        else form.reset();
        return;
      }
      setErrorMessage(payload?.error || `Something went wrong. Please try again or call ${settings.phone}.`);
      setStatus("error");
    } catch {
      setErrorMessage("We could not confirm your submission. Please call or email EEE before trying again.");
      setStatus("error");
    }
  }

  if (!enabled) return (
    <div className="rounded-md border border-brand-line bg-white p-5 shadow-card md:p-6" role="status">
      <h2 className="text-2xl font-semibold text-brand-ink">Contact EEE Directly</h2>
      <p className="mt-3 leading-7 text-brand-muted">Online submissions are temporarily paused. Please call or email EEE about your inquiry.</p>
      <div className="mt-5 flex flex-wrap gap-4">
        <a className="font-semibold text-brand-forest underline" href={settings.phoneHref}>Call {settings.phone}</a>
        <a className="font-semibold text-brand-forest underline" href={settings.emailHref}>Email {settings.email}</a>
      </div>
    </div>
  );

  return (
    <form onSubmit={submit} onInput={() => { if (status === "success") setStatus("idle"); }} className="grid gap-5 rounded-md border border-brand-line bg-white p-5 shadow-card md:p-6" noValidate={false}>
      <label hidden aria-hidden="true">
        Company
        <input name="company" tabIndex={-1} autoComplete="off" />
      </label>
      <div className="border-b border-brand-line pb-5">
        <h2 className="text-2xl font-semibold text-brand-ink">{isRental ? "Request Your Rental Estimate" : "Send EEE a Message"}</h2>
        <p className="mt-2 text-sm leading-6 text-brand-muted">{isRental ? "Start with your contact information and the property address. EEE will review comparable rentals and follow up to discuss a realistic rent range and any details that could affect it." : "Tell EEE what you need help with and the team will respond to your inquiry."}</p>
      </div>
      {isRental ? (
        <Field label="Owner Name" name="ownerName" autoComplete="name" required />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="First Name" name="firstName" required />
          <Field label="Last Name" name="lastName" required />
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" required />
      </div>
      <Field label="Property Address" name="propertyAddress" autoComplete="street-address" required={isRental} />
      {isRental ? (
        <details className="rounded-md border border-brand-line bg-brand-linen px-4">
          <summary className="cursor-pointer py-3 text-sm font-semibold text-brand-forest">Add property details (optional)</summary>
          <div className="grid gap-4 border-t border-brand-line pb-4 pt-4 md:grid-cols-2">
            <Field label="City" name="city" />
            <SelectField label="Property Type" name="propertyType" placeholder="Select if known" options={["Single-family home", "Luxury single-family home", "Small multifamily", "Other"]} />
            <Field label="Number of Bedrooms" name="bedrooms" />
            <Field label="Number of Bathrooms" name="bathrooms" />
            <SelectField label="Current Property Status" name="currentPropertyStatus" placeholder="Select if known" options={["Preparing to rent", "Vacant", "Occupied by owner", "Tenant occupied", "Not sure yet"]} />
            <SelectField label="Currently Rented?" name="currentlyRented" placeholder="Select if known" options={["No", "Yes"]} />
            <Field label="Current Monthly Rent" name="currentMonthlyRent" />
            <SelectField label="Desired Management Start Timeframe" name="managementStartTimeframe" placeholder="Select if known" options={["As soon as practical", "Within 30 days", "1-3 months", "3+ months", "Just researching"]} />
            <label className="grid gap-2 text-sm font-semibold text-brand-ink md:col-span-2">
              Additional Comments or Questions
              <textarea className="min-h-24 rounded-md border border-brand-line bg-white p-3 text-base font-normal text-brand-ink focus:border-brand-forest" name="message" />
            </label>
          </div>
        </details>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="City" name="city" />
            <SelectField label="Reason for Contact" name="reason" options={["Property management inquiry", "Rental estimate", "Switching managers", "Available rental", "Other"]} />
          </div>
          <label className="grid gap-2 text-sm font-semibold text-brand-ink">
            Message
            <textarea className="min-h-32 rounded-md border border-brand-line bg-brand-linen p-3 text-base font-normal text-brand-ink shadow-inner shadow-brand-line/20 focus:border-brand-forest" name="message" required />
          </label>
        </>
      )}
      <div className="space-y-1 text-sm leading-6 text-brand-muted">
        <label className="flex min-h-11 items-start gap-3">
          <input className="mt-1 h-4 w-4 shrink-0" type="checkbox" name="consent" aria-describedby={privacyId} required />
          <span>I agree that EEE Property Management may contact me about this inquiry, subject to the Privacy Policy.</span>
        </label>
        <p id={privacyId} className="pl-7"><a href="/privacy" className="inline-flex min-h-6 items-center font-semibold text-brand-forest underline">Read the Privacy Policy</a></p>
      </div>
      {status === "error" && (
        <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-brand-error">
          <p className="font-semibold">{errorMessage}</p>
          <p className="mt-2">Need help? <a className="font-semibold underline" href={settings.phoneHref}>Call EEE</a> or <a className="font-semibold underline" href={settings.emailHref}>email EEE</a>.</p>
        </div>
      )}
      <button type="submit" className="min-h-12 rounded-md bg-brand-forest px-5 font-semibold text-white shadow-card hover:bg-brand-ink disabled:opacity-70" disabled={status === "submitting"}>
        {status === "submitting" ? "Submitting..." : isRental ? "Get My Free Rental Estimate" : "Contact EEE Property Management"}
      </button>
      <p className="text-sm leading-6 text-brand-muted">
        {isRental
          ? "No spam. No pressure. No information sharing. Your information stays private and will only be used to contact you about your rental estimate or property management questions."
          : "No spam. No pressure. Your information will only be used to respond to your property-management inquiry."}
      </p>
      {status === "success" && !isRental && <p role="status" className="rounded-md bg-brand-mist p-3 text-sm font-semibold text-brand-success">Thanks. Your message has been received. You can use the form above to send another message.</p>}

    </form>
  );
}
