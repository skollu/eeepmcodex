import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ButtonLink";
import { Section } from "@/components/Section";
import { pageMetadata } from "@/lib/pages";

const title = "Taking Over a Bothell Rental With Unresolved Habitability Concerns";
const description = "How EEE addressed ongoing concerns at a Bothell rental and kept the owner and tenant informed during the management transition.";
const path = "/resources/bothell-rental-management-takeover";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(null, { title, description, path });
}

export default function BothellRentalTakeoverPage() {
  return (
    <>
      <Section headingLevel={1} eyebrow="Owner case study" title={title} tone="linen">
        <div className="max-w-3xl space-y-7 rounded-md border border-brand-line bg-white p-6 leading-8 text-brand-muted md:p-8">
          <div>
            <h2 className="mb-2 text-xl font-semibold text-brand-ink">The situation</h2>
            <p>An owner asked EEE to take over a Bothell rental while the tenant was dealing with ongoing habitability concerns.</p>
          </div>
          <div>
            <h2 className="mb-2 text-xl font-semibold text-brand-ink">What EEE did</h2>
            <p>We addressed the concerns and kept both the owner and tenant informed as the work moved forward.</p>
          </div>
          <div>
            <h2 className="mb-2 text-xl font-semibold text-brand-ink">The outcome</h2>
            <p>The owner felt more confident about how the situation was being handled, and the tenant was pleased with how responsive our team was.</p>
          </div>
        </div>
      </Section>
      <Section title="Considering a change in property management?" tone="mist">
        <p className="mb-6 max-w-2xl leading-8 text-brand-muted">If you own a rental in Bothell and are dealing with unresolved repairs or considering a change in managers, talk with EEE about what to do next.</p>
        <div className="flex flex-wrap items-center gap-4">
          <ButtonLink href="/contact">Talk With EEE</ButtonLink>
          <Link href="/switching-property-managers" className="font-semibold text-brand-forest underline">See how switching works</Link>
        </div>
      </Section>
    </>
  );
}
