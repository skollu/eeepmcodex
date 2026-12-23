import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ButtonLink";
import { Section } from "@/components/Section";
import { cityPages, citySlugs } from "@/lib/city-pages";
import { pageMetadata } from "@/lib/pages";

type Props = { params: Promise<{ city: string }> };

export function generateStaticParams() {
  return citySlugs.map((city) => ({ city }));
}

async function selectedCity(params: Props["params"]) {
  const { city } = await params;
  const match = cityPages.find(({ slug }) => slug === city);
  if (!match) notFound();
  return match;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = await selectedCity(params);
  return pageMetadata(null, {
    title: `Property Management for ${city.name} Rental Owners`,
    description: city.description,
    path: `/property-management/${city.slug}`
  });
}

export default async function CityPage({ params }: Props) {
  const city = await selectedCity(params);
  return (
    <>
      <Section headingLevel={1} eyebrow={city.county + ", Washington"} title={`Property Management for ${city.name} Rental Owners`} tone="linen">
        <p className="mb-6 max-w-3xl text-lg leading-8 text-brand-muted">{city.intro}</p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/rental-estimate">Get a Free Rental Estimate</ButtonLink>
          <ButtonLink href="/contact" variant="secondary">Talk With EEE</ButtonLink>
        </div>
      </Section>
      <Section title={city.heading} tone="white">
        <div className="max-w-3xl space-y-5 leading-8 text-brand-muted">
          {city.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          <Link href={city.related[0]} className="font-semibold text-brand-forest underline">{city.related[1]}</Link>
        </div>
      </Section>
      <Section title={city.question} tone="mist">
        <p className="mb-6 max-w-3xl leading-8 text-brand-muted">{city.answer}</p>
        <Link href="/property-management-services" className="font-semibold text-brand-forest underline">See all property management services</Link>
      </Section>
    </>
  );
}
