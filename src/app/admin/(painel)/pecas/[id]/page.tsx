import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { centsToInput } from "@/lib/pricing";
import { requireUser } from "@/server/auth";
import { adminGetProduct, listCategories } from "@/server/catalog";
import { mediaUrl } from "@/server/media-url";

export const metadata: Metadata = { title: "Editar peça" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const id = Number((await params).id);
  const sp = await searchParams;
  const p = Number.isInteger(id) ? (await adminGetProduct(id)) : null;
  if (!p) notFound();
  return (
    <>
      <div className="admin-head">
        <div>
          <p className="breadcrumbs">
            <Link href="/admin/pecas">Peças</Link> / {p.ref}
          </p>
          <h1>{p.name}</h1>
        </div>
        {p.status === "published" ? (
          <Link href={`/pecas/${p.slug}`} target="_blank" className="btn btn-ghost">
            Ver no site ↗
          </Link>
        ) : null}
      </div>
      {sp.ok ? (
        <div className="alert alert-ok" role="status" style={{ marginBottom: "1.5rem" }}>
          Peça salva{p.status === "published" ? " e publicada no site" : " (rascunho — não aparece no site)"}.
        </div>
      ) : null}
      <ProductForm
        key={p.updatedAt}
        categories={(await listCategories())}
        v={{
          id: p.id,
          name: p.name,
          description: p.description,
          categoryId: p.categoryId,
          price: centsToInput(p.priceCents),
          showPrice: p.showPrice,
          colors: p.colors.join(", "),
          sizes: p.sizes.join(", "),
          occasions: p.occasions,
          styles: p.styles,
          isNew: p.isNew,
          isFeatured: p.isFeatured,
          status: p.status,
          sort: p.sort,
          images: p.images.map((m) => ({ id: m.id, url: mediaUrl(m, 480), alt: m.alt })),
        }}
      />
    </>
  );
}
