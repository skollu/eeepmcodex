import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ButtonLink";
import { Section } from "@/components/Section";
import { pageMetadata } from "@/lib/pages";

const title = "Property Management for Bellevue Rental Owners";
const description = "Bellevue rental owners can get help with pricing, leasing, tenant communication, and day-to-day management from EEE Property Management.";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(null, { title, description, path: "/property-management/bellevue" });
}

export default function BellevuePropertyManagementPage() {
  return (
    <>
      <Section headingLevel={1} eyebrow="Bellevue, Washington" title={title} tone="linen">
        <div className="max-w-3xl space-y-5 text-lg leading-8 text-brand-muted">
          <p>Renting out your Bellevue home for the first time, or looking for a more responsive property manager? EEE’s local team helps you decide what to charge, what to do before listing, and what to expect once a tenant moves in.</p>
          <p>Start with a rental estimate. We’ll review comparable rentals and discuss how the condition, features, and availability of your property factor into a realistic rent range.</p>
          <div><ButtonLink href="/rental-estimate">Get a Free Rental Estimate</ButtonLink></div>
        </div>
      </Section>
      <Section title="Preparing a Bellevue home for rent" tone="white">
        <div className="max-w-3xl space-y-5 leading-8 text-brand-muted">
          <p>If you’re turning a former home into a rental, we can help you work through what needs attention before listing and what can wait. For a condo or townhome, tell us about any association rules or move-in requirements so we can discuss them up front.</p>
          <p>We handle rental marketing, showings, applicant screening, lease coordination, and ongoing management. Once the home is rented, we coordinate maintenance, communicate with tenants, and provide owner reporting.</p>
          <p><Link className="font-semibold text-brand-forest underline" href="/resources/bellevue-landlord-checklist">Read the first-time landlord checklist</Link></p>
          <Link className="font-semibold text-brand-forest underline" href="/property-management-services">See what full-service management includes</Link>
        </div>
      </Section>
      <Section title="Already have a tenant or a property manager?" tone="mist">
        <div className="max-w-3xl space-y-5 leading-8 text-brand-muted">
          <p>If you’re switching managers, we can talk through the handoff, including the lease, deposit records, pending maintenance, and when to communicate with the tenant.</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/switching-property-managers" variant="secondary">See how switching works</ButtonLink>
            <ButtonLink href="/contact" variant="secondary">Talk with EEE</ButtonLink>
          </div>
        </div>
      </Section>
    </>
  );
}
