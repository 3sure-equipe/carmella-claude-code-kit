import type { Metadata } from "next";
import Link from "next/link";
import { ProductForm } from "@/components/admin/ProductForm";
import { requireUser } from "@/server/auth";
import { listCategories } from "@/server/catalog";

export const metadata: Metadata = { title: "Cadastrar peça" };

export default async function NewProduct() {
  await requireUser();
  return (
    <>
      <div className="admin-head">
        <div>
          <p className="breadcrumbs">
            <Link href="/admin/pecas">Peças</Link> / Nova
          </p>
          <h1>Cadastrar peça</h1>
        </div>
      </div>
      <ProductForm
        categories={(await listCategories())}
        v={{ id: null, name: "", description: "", categoryId: null, price: "", showPrice: true, colors: "", sizes: "", occasions: [], styles: [], isNew: true, isFeatured: false, status: "draft", sort: 0, images: [] }}
      />
    </>
  );
}
