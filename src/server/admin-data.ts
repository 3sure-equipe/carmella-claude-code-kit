import { adminListProducts } from "./catalog";
import { mediaUrl } from "./media-url";

/** Lista de peças no formato do seletor de promoções/looks. */
export async function pickableProducts() {
  return (await adminListProducts())
    .filter((p) => p.status !== "archived")
    .map((p) => ({
      id: p.id,
      name: p.name,
      ref: p.ref,
      priceCents: p.priceCents,
      status: p.status,
      category: p.category?.name ?? null,
      thumb: p.images[0] ? mediaUrl(p.images[0], 480) : null,
    }));
}
