import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { requireUser } from "@/server/auth";
import { adminListProducts, listCategories } from "@/server/catalog";

export const metadata: Metadata = { title: "Categorias" };

export default async function Categories() {
  await requireUser();
  const products = (await adminListProducts());
  const cats = (await listCategories()).map((c) => ({ ...c, count: products.filter((p) => p.categoryId === c.id).length }));
  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Categorias</h1>
          <p>Usadas no filtro do catálogo. Só aparecem no site as categorias com peças publicadas.</p>
        </div>
      </div>
      <CategoryManager categories={cats} />
    </>
  );
}
