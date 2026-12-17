import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PromotionForm } from "@/components/admin/PromotionForm";
import { PromotionActions } from "@/components/admin/PromotionActions";
import { centsToInput } from "@/lib/pricing";
import { STATUS_LABEL } from "@/lib/promotion-rules";
import { dateToStoreLocal } from "@/lib/time";
import { pickableProducts } from "@/server/admin-data";
import { requireUser } from "@/server/auth";
import { getPromotion } from "@/server/promotions";

export const metadata: Metadata = { title: "Editar promoção" };

export default async function EditPromotion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const id = Number((await params).id);
  const sp = await searchParams;
  const p = Number.isInteger(id) ? (await getPromotion(id)) : null;
  if (!p) notFound();
  const ended = p.effective === "ended";
  return (
    <>
      <div className="admin-head">
        <div>
          <p className="breadcrumbs">
            <Link href="/admin/promocoes">Promoções</Link> / Editar
          </p>
          <h1>{p.title}</h1>
          <p>
            <span className={`status status-${p.effective}`}>{STATUS_LABEL[p.effective]}</span>
          </p>
        </div>
        <PromotionActions id={p.id} effective={p.effective} title={p.title} />
      </div>
      {sp.duplicada ? (
        <div className="alert alert-ok" role="status" style={{ marginBottom: "1.5rem" }}>
          Cópia criada como rascunho. Ajuste as datas e publique quando quiser.
        </div>
      ) : null}
      {p.effective === "expired" ? (
        <div className="alert alert-warn" style={{ marginBottom: "1.5rem" }}>
          O período desta promoção terminou e ela já saiu do site. Para repetir, ajuste as datas ou use “Duplicar”.
        </div>
      ) : null}
      {ended ? (
        <div className="alert alert-warn">Promoção encerrada — mantida como histórico. Use “Duplicar” para criar uma nova a partir dela.</div>
      ) : (
        <PromotionForm
          id={p.id}
          currentStatus={p.status}
          products={(await pickableProducts())}
          initial={{
            title: p.title,
            reason: p.reason,
            reasonOther: p.reasonOther,
            showReason: p.showReason,
            discountType: p.discountType,
            percent: p.percent != null ? String(p.percent).replace(".", ",") : "",
            conditions: p.conditions,
            startsLocal: dateToStoreLocal(p.startsAt),
            endsLocal: dateToStoreLocal(p.endsAt),
            items: p.items.map((i) => ({ productId: i.productId, original: centsToInput(i.originalCents), promo: centsToInput(i.promoCents) })),
          }}
        />
      )}
    </>
  );
}
