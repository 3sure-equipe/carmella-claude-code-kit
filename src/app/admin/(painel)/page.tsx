import type { Metadata } from "next";
import Link from "next/link";
import { formatDateTime } from "@/lib/time";
import { requireUser } from "@/server/auth";
import { adminListLooks, adminListProducts } from "@/server/catalog";
import { listPromotions } from "@/server/promotions";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Início" };

export default async function Dashboard() {
  const user = await requireUser();
  const promos = (await listPromotions());
  const products = (await adminListProducts());
  const looks = (await adminListLooks());
  const s = (await getSettings());
  const active = promos.filter((p) => p.effective === "active");
  const scheduled = promos.filter((p) => p.effective === "scheduled");
  const published = products.filter((p) => p.status === "published");
  const demo = products.filter((p) => p.isDemo).length + looks.filter((l) => l.isDemo).length;

  const pending: { text: string; href: string }[] = [];
  const labels = { whatsapp: "WhatsApp", phone: "Telefone", email: "E-mail", address: "Endereço", hours: "Horário", instagram: "Instagram", shipping: "Envios" } as const;
  for (const k of Object.keys(labels) as (keyof typeof labels)[]) {
    if (!s[k].verified) pending.push({ text: `${labels[k]}: confirmar para aparecer no site`, href: "/admin/loja" });
  }
  if (!s.aboutApproved) pending.push({ text: "História “A Carmella”: revisar e aprovar o texto", href: "/admin/loja" });
  if (!s.heroMediaId) pending.push({ text: "Enviar a foto de abertura da página inicial", href: "/admin/loja" });
  if (!s.logoMediaId) pending.push({ text: "Enviar o logotipo oficial em boa resolução", href: "/admin/loja" });
  if (!s.storeMediaIds.length) pending.push({ text: "Enviar fotos da fachada e do interior", href: "/admin/loja" });
  if (!published.length) pending.push({ text: "Cadastrar e publicar as primeiras peças", href: "/admin/pecas/nova" });
  if (demo) pending.push({ text: `Remover ${demo} item(ns) de demonstração antes de divulgar o site`, href: "/admin/pecas" });

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Olá, {user.name.split(" ")[0]}</h1>
          <p>O que está acontecendo no site agora.</p>
        </div>
        <Link href="/admin/promocoes/nova" className="btn btn-whats">
          + Nova promoção
        </Link>
      </div>
      <div className="stats" style={{ marginBottom: "2rem" }}>
        <Link className="stat" href="/admin/promocoes?aba=no-ar">
          <strong>{active.length}</strong>
          <span>promoções no ar</span>
        </Link>
        <Link className="stat" href="/admin/promocoes?aba=agendadas">
          <strong>{scheduled.length}</strong>
          <span>agendadas</span>
        </Link>
        <Link className="stat" href="/admin/pecas">
          <strong>{published.length}</strong>
          <span>peças publicadas</span>
        </Link>
        <Link className="stat" href="/admin/looks">
          <strong>{looks.filter((l) => l.status === "published").length}</strong>
          <span>looks publicados</span>
        </Link>
      </div>
      <div className="grid-2">
        <section className="panel">
          <h2>Promoções no ar</h2>
          {active.length ? (
            <ul style={{ margin: 0, paddingLeft: "1.1em", display: "grid", gap: ".5rem" }}>
              {active.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/promocoes/${p.id}`}>{p.title}</Link> <span className="note">até {formatDateTime(p.endsAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="note">Nenhuma promoção no ar. O site mostra uma mensagem elegante na aba Promoções.</p>
          )}
        </section>
        <section className="panel">
          <h2>
            Pendências<small>Itens para deixar o site pronto para divulgar.</small>
          </h2>
          {pending.length ? (
            <ul style={{ margin: 0, paddingLeft: "1.1em", display: "grid", gap: ".5rem" }}>
              {pending.map((p) => (
                <li key={p.text}>
                  <Link href={p.href}>{p.text}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Tudo certo por aqui.</p>
          )}
        </section>
      </div>
    </>
  );
}
