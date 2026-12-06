import type { Metadata } from "next";
import Image from "next/image";
import { db } from "@/lib/db";
import PageHeader from "@/components/PageHeader";
import Section from "@/components/Section";

export const revalidate = 300;
export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage() {
  const images = await db.galleryImage.findMany({ orderBy: { createdAt: "desc" }, take: 120 });
  return (
    <>
      <PageHeader title="Gallery" lead="Moments from around campus." crumbs={[{ label: "Campus life" }, { label: "Gallery" }]} />
      <Section>
        {images.length === 0 ? <p className="text-muted">Photos will be added soon.</p> : (
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {images.map((g) => (
              <li key={g.id}>
                <a href={`/api/gallery/${g.id}/full`} target="_blank" rel="noopener noreferrer" className="group block overflow-hidden rounded-xl border border-line">
                  <Image src={`/api/gallery/${g.id}/thumb`} alt={g.title} width={g.width} height={g.height} unoptimized loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-105" />
                </a>
                <p className="mt-1.5 text-sm text-muted">{g.title}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
