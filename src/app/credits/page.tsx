import type { Metadata } from "next";
import Image from "next/image";
import { photos } from "@/lib/photos";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const metadata: Metadata = { title: "Photo credits" };

export default function CreditsPage() {
  return (
    <>
      <PageHeader title="Photo credits" lead="Placeholder photographs used on this demonstration site." crumbs={[{ label: "Credits" }]} />
      <Section>
        <p className="max-w-2xl text-muted">
          These images come from Unsplash and are used under the Unsplash License. They are placeholders and will be replaced by the college&apos;s own photographs.
        </p>
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {Object.values(photos).map((p) => (
            <li key={p.src}>
              <Image src={p.src} alt={p.alt} width={p.w} height={p.h} sizes="(min-width: 768px) 33vw, 100vw" className="rounded-xl" />
              <a href={p.page} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-block text-sm text-brand underline underline-offset-4">
                View on Unsplash
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
