import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ButtonLink";
import { Section } from "@/components/Section";
import { pageMetadata } from "@/lib/pages";

const title = "Before You Rent Out Your Bellevue Home";
const description = "A practical checklist for Bellevue owners renting out a home: set rent, prioritize repairs, prepare for showings, and plan the move-in handoff.";
const path = "/resources/bellevue-landlord-checklist";

const steps = [
  ["Set a realistic rent range", "Compare homes with similar size, condition, parking, and availability. Share what is distinctive about your home so the estimate reflects the property rather than just its ZIP code."],
  ["Decide what to fix first", "Separate repairs and cleaning that affect move-in from upgrades that can wait. If the home is a condo or townhome, gather any association information that affects showings or move-in."],
  ["Plan how you will show the home", "Decide when it can be photographed and shown, how someone will get access, and when it will actually be ready for a tenant."],
  ["Get the lease and move-in handoff organized", "Keep the signed lease, keys, condition notes, and contact details in one place. Make sure everyone knows who answers questions after move-in."],
  ["Choose how you want to handle ongoing management", "Decide who will collect rent, coordinate repairs, and update you. Agree on which decisions you want to approve and which you want the manager to handle."]
];

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(null, { title, description, path });
}

export default function BellevueLandlordChecklistPage() {
  return (
    <>
      <Section headingLevel={1} eyebrow="First-time landlord checklist" title={title} tone="linen">
        <p className="mb-6 max-w-3xl text-lg leading-8 text-brand-muted">Start with these five decisions before you list.</p>
        <ol className="max-w-3xl list-decimal space-y-5 rounded-md border border-brand-line bg-white py-6 pl-12 pr-6 marker:font-semibold marker:text-brand-forest">
          {steps.map(([heading, body]) => (
            <li key={heading} className="pl-1">
              <h2 className="font-semibold text-brand-ink">{heading}</h2>
              <p className="mt-1 leading-7 text-brand-muted">{body}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6"><Link href="/property-management/bellevue" className="font-semibold text-brand-forest underline">Explore Bellevue property management</Link></p>
      </Section>
      <Section title="Not sure where to start?" tone="mist">
        <p className="mb-6 max-w-2xl leading-8 text-brand-muted">Ask EEE for a free rental estimate and tell us what you are weighing. We can help you put the steps in order.</p>
        <ButtonLink href="/rental-estimate">Get a Free Rental Estimate</ButtonLink>
      </Section>
    </>
  );
}
