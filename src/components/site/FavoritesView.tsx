"use client";

import Link from "next/link";
import { useMemo } from "react";
import { lookMessage, waLink } from "@/lib/whatsapp";
import { IconWhats } from "../icons";
import { clearFavorites, useFavorites } from "./favorites";

export type FavItem = { slug: string; name: string; ref: string; card: React.ReactNode };

export function FavoritesView({ all, whatsapp }: { all: FavItem[]; whatsapp: string | null }) {
  const favs = useFavorites();
  const items = useMemo(() => all.filter((i) => favs.includes(i.slug)), [all, favs]);
  const missing = favs.length - items.length;
  const href = items.length
    ? waLink(whatsapp, lookMessage({ items: items.map((i) => ({ name: i.name, ref: i.ref })) }).replace("Montei um look no site", "Separei estas peças nos favoritos do site"))
    : null;

  if (!items.length) {
    return (
      <div className="empty">
        <h2>Sua lista está vazia</h2>
        <p>Toque no coração das peças para guardá-las aqui. Elas ficam salvas só neste aparelho, sem cadastro.</p>
        <Link href="/pecas" className="btn">
          Ver as peças
        </Link>
        {missing > 0 ? <p className="note">Algumas peças salvas não estão mais no site.</p> : null}
      </div>
    );
  }
  return (
    <div style={{ display: "grid", gap: "2rem" }}>
      <div className="result-bar">
        <span aria-live="polite">
          {items.length} {items.length === 1 ? "peça salva" : "peças salvas"}
          {missing > 0 ? ` · ${missing} não está(ão) mais disponível(is) no site` : ""}
        </span>
        <button type="button" className="text-link" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={() => clearFavorites()}>
          Limpar lista
        </button>
      </div>
      <div className="product-grid cols-4">
        {items.map((i) => (
          <div key={i.slug}>{i.card}</div>
        ))}
      </div>
      <div className="hero-ctas">
        {href ? (
          <a href={href} className="btn btn-whats" target="_blank" rel="noopener noreferrer">
            <IconWhats /> Enviar lista para a loja
          </a>
        ) : null}
      </div>
      <p className="note">Favoritos não reservam peças nem garantem estoque. A equipe confirma a disponibilidade no atendimento.</p>
    </div>
  );
}
