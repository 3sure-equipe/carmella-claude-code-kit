import type { Metadata } from "next";
import Link from "next/link";
import { PromotionActions } from "@/components/admin/PromotionActions";
import { formatPercent } from "@/lib/pricing";
import { STATUS_LABEL, type EffectiveStatus } from "@/lib/promotion-rules";
import { formatDateTime } from "@/lib/time";
import { requireUser } from "@/server/auth";
import { listPromotions } from "@/server/promotions";

export const metadata: Metadata = { title: "Promoções" };

const TABS: { key: string; label: string; match: EffectiveStatus[] }[] = [
  { key: "todas", label: "Todas", match: ["active", "scheduled", "draft", "paused", "expired", "ended"] },
  { key: "no-ar", label: "No ar", match: ["active"] },
  { key: "agendadas", label: "Agendadas", match: ["scheduled"] },
  { key: "rascunhos", label: "Rascunhos", match: ["draft"] },
  { key: "pausadas", label: "Pausadas", match: ["paused"] },
  { key: "historico", label: "Encerradas e expiradas", match: ["ended", "expired"] },
];

type SP = Promise<Record<string, string | undefined>>;

export default async function AdminPromotions({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.aba) ?? TABS[0];
  const all = (await listPromotions());
  const list = all.filter((p) => tab.match.includes(p.effective));
  const count = (t: (typeof TABS)[number]) => all.filter((p) => t.match.includes(p.effective)).length;

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Promoções</h1>
          <p>Crie, agende, publique, pause e encerre ofertas. O site atualiza na hora.</p>
        </div>
        <Link href="/admin/promocoes/nova" className="btn btn-whats">
          + Nova promoção
        </Link>
      </div>

      {sp.ok ? (
        <div className="alert alert-ok" role="status" style={{ marginBottom: "1.5rem" }}>
          {sp.ok === "publicada" ? "Promoção publicada. Confira no site." : "Promoção salva."}{" "}
          <Link href="/promocoes" target="_blank">
            Ver página de promoções ↗
          </Link>
        </div>
      ) : null}

      <nav className="tabs" aria-label="Filtrar promoções">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/promocoes?aba=${t.key}`} className="chip" aria-current={t.key === tab.key ? "true" : undefined}>
            {t.label} ({count(t)})
          </Link>
        ))}
      </nav>

      {list.length ? (
        <div className="list">
          {list.map((p) => (
            <article key={p.id} className="row">
              <div>
                <p style={{ display: "flex", gap: ".6rem", alignItems: "center", flexWrap: "wrap" }}>
                  <span className={`status status-${p.effective}`}>{STATUS_LABEL[p.effective]}</span>
                  <span className="row-title">{p.title}</span>
                </p>
                <p className="row-meta">
                  <span>{p.reasonLabel}{p.showReason ? " (visível)" : " (só no painel)"}</span>
                  <span>
                    {p.discountType === "percent" ? `${formatPercent(p.percent ?? 0)} de desconto` : "Preço fixo por peça"}
                  </span>
                  <span>
                    {p.items.length} {p.items.length === 1 ? "peça" : "peças"}
                  </span>
                  <span>
                    {formatDateTime(p.startsAt)} → {formatDateTime(p.endsAt)}
                  </span>
                </p>
              </div>
              <PromotionActions id={p.id} effective={p.effective} title={p.title} />
            </article>
          ))}
        </div>
      ) : (
        <div className="empty" style={{ background: "#fff" }}>
          <h2>{tab.key === "todas" ? "Nenhuma promoção criada ainda" : `Nada em “${tab.label}”`}</h2>
          <p>Uma promoção leva poucos minutos: escolha as peças, o desconto e o período.</p>
          <Link href="/admin/promocoes/nova" className="btn btn-whats">
            Criar promoção
          </Link>
        </div>
      )}
    </>
  );
}
