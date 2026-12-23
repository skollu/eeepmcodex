import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ButtonLink";
import { Section } from "@/components/Section";
import { pageMetadata } from "@/lib/pages";

const title = "Property Management for Bothell Rental Owners";
const description = "EEE helps Bothell owners take over an occupied rental, prepare a home for leasing, and manage tenant communication and maintenance.";
const path = "/property-management/bothell";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(null, { title, description, path });
}

export default function BothellPropertyManagementPage() {
  return (
    <>
      <Section headingLevel={1} eyebrow="Bothell, Washington" title={title} tone="linen">
        <div className="max-w-3xl space-y-5 text-lg leading-8 text-brand-muted">
          <p>Already have a tenant in place? You don’t need to wait for a vacancy to talk with EEE about taking over management of your Bothell rental. Start with what needs attention now and what you want to change.</p>
          <p>If the home is vacant or not yet listed, we can start with a rent estimate and talk through what needs to happen before the first showing.</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/rental-estimate">Get a Free Rental Estimate</ButtonLink>
            <ButtonLink href="/contact" variant="secondary">Talk With EEE About a Takeover</ButtonLink>
          </div>
        </div>
      </Section>
      <Section title="Start with the handoff, not just the lease" tone="white">
        <div className="max-w-3xl space-y-5 leading-8 text-brand-muted">
          <p>For an occupied home, we can discuss the current lease, tenant communication, outstanding repairs, and records that need to transfer. It helps to know what has already been promised to the tenant and which decisions need your approval.</p>
          <div className="rounded-md border border-brand-line bg-brand-mist p-5">
            <h3 className="text-xl font-semibold text-brand-ink">A Bothell rental takeover</h3>
            <p className="mt-2">EEE took over a Bothell rental with ongoing habitability concerns, addressed those concerns, and kept the owner and tenant informed as the work moved forward.</p>
            <p className="mt-3"><Link className="font-semibold text-brand-forest underline" href="/resources/bothell-rental-management-takeover">Read the Bothell owner story</Link></p>
          </div>
          <p><Link className="font-semibold text-brand-forest underline" href="/switching-property-managers">See how switching property managers works</Link></p>
        </div>
      </Section>
      <Section title="Preparing an empty Bothell rental?" tone="mist">
        <div className="max-w-3xl space-y-5 leading-8 text-brand-muted">
          <p>We can review comparable rentals and help you decide what to prepare before listing. EEE handles marketing, showings, applicant screening, and lease coordination. After move-in, we support tenant communication, maintenance, and owner reporting.</p>
          <Link className="font-semibold text-brand-forest underline" href="/property-management-services">See what full-service management includes</Link>
        </div>
      </Section>
    </>
  );
}
