import type { Metadata } from "next";
import Link from "next/link";
import { PromotionForm } from "@/components/admin/PromotionForm";
import { emptyPromotion } from "@/lib/promotion-form";
import { pickableProducts } from "@/server/admin-data";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Nova promoção" };

export default async function NewPromotion() {
  await requireUser();
  return (
    <>
      <div className="admin-head">
        <div>
          <p className="breadcrumbs">
            <Link href="/admin/promocoes">Promoções</Link> / Nova
          </p>
          <h1>Nova promoção</h1>
          <p>Preencha os quatro passos. Você pode salvar como rascunho e publicar depois.</p>
        </div>
      </div>
      <PromotionForm id={null} initial={emptyPromotion()} products={(await pickableProducts())} currentStatus={null} />
    </>
  );
}
