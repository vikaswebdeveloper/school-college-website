import Image from "next/image";
import ActionForm from "@/components/ActionForm";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { deleteGalleryAction, uploadGalleryAction } from "./actions";

export default async function AdminGallery() {
  await requireRole("ADMIN");
  const images = await db.galleryImage.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-2xl">Gallery</h1>
        {images.length === 0 ? <p className="mt-4 text-sm text-muted">No photos yet.</p> : (
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {images.map((g) => (
              <li key={g.id} className="overflow-hidden rounded-lg border border-line">
                <Image src={`/api/gallery/${g.id}/thumb`} alt={g.title} width={g.width} height={g.height} unoptimized className="aspect-[4/3] w-full object-cover" />
                <div className="flex items-center justify-between gap-2 p-2 text-xs">
                  <span className="truncate">{g.title}</span>
                  <form action={deleteGalleryAction}>
                    <input type="hidden" name="id" value={g.id} />
                    <button className="rounded border border-line px-2 py-1 hover:bg-surface">Delete</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="h-fit rounded border border-line p-4">
        <h2 className="mb-3 !text-lg">Add a photo</h2>
        <ActionForm
          action={uploadGalleryAction}
          submit="Upload"
          fields={[
            { name: "title", label: "Title" },
            { name: "file", label: "Image", type: "file", accept: "image/jpeg,image/png,image/webp", hint: "JPEG, PNG or WebP, up to 6 MB. Location data is removed automatically." },
          ]}
        />
      </div>
    </section>
  );
}
