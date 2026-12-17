import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LookForm } from "@/components/admin/LookForm";
import { pickableProducts } from "@/server/admin-data";
import { requireUser } from "@/server/auth";
import { adminGetLook } from "@/server/catalog";
import { mediaUrl } from "@/server/media-url";

export const metadata: Metadata = { title: "Editar look" };

export default async function EditLook({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const id = Number((await params).id);
  const sp = await searchParams;
  const l = Number.isInteger(id) ? (await adminGetLook(id)) : null;
  if (!l) notFound();
  return (
    <>
      <div className="admin-head">
        <div>
          <p className="breadcrumbs">
            <Link href="/admin/looks">Looks</Link> / Editar
          </p>
          <h1>{l.title}</h1>
        </div>
        {l.status === "published" ? (
          <Link href={`/looks/${l.slug}`} target="_blank" className="btn btn-ghost">
            Ver no site ↗
          </Link>
        ) : null}
      </div>
      {sp.ok ? (
        <div className="alert alert-ok" role="status" style={{ marginBottom: "1.5rem" }}>
          Look salvo.
        </div>
      ) : null}
      <LookForm
        key={l.id + String(l.mediaId) + l.status}
        products={(await pickableProducts())}
        v={{
          id: l.id,
          title: l.title,
          description: l.description,
          status: l.status,
          sort: l.sort,
          productIds: l.productIds,
          photo: l.media ? { id: l.media.id, url: mediaUrl(l.media, 480), alt: l.media.alt } : null,
        }}
      />
    </>
  );
}
