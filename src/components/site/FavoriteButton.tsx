"use client";

import { IconHeart } from "../icons";
import { toggleFavorite, useFavorites } from "./favorites";

export function FavoriteButton({ slug, name, withLabel = false }: { slug: string; name: string; withLabel?: boolean }) {
  const favs = useFavorites();
  const on = favs.includes(slug);
  if (withLabel) {
    return (
      <button type="button" className="btn btn-ghost" aria-pressed={on} onClick={() => toggleFavorite(slug)}>
        <IconHeart style={on ? { fill: "var(--ember)", stroke: "var(--ember)" } : undefined} />
        {on ? "Salva nos favoritos" : "Salvar nos favoritos"}
      </button>
    );
  }
  return (
    <button
      type="button"
      className="fav-btn"
      aria-pressed={on}
      aria-label={on ? `Remover ${name} dos favoritos` : `Salvar ${name} nos favoritos`}
      onClick={() => toggleFavorite(slug)}
    >
      <IconHeart />
    </button>
  );
}

export function FavoritesCount() {
  const n = useFavorites().length;
  return n ? (
    <span className="count" aria-hidden="true">
      {n}
    </span>
  ) : null;
}
