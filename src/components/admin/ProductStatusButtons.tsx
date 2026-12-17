"use client";

import { useTransition } from "react";
import type { ProductStatus } from "@/server/catalog";
import { productStatusAction } from "@/server/actions/products";

export function ProductStatusButtons({ id, status }: { id: number; status: ProductStatus }) {
  const [pending, start] = useTransition();
  const go = (s: ProductStatus) => start(() => productStatusAction(id, s));
  return (
    <>
      {status !== "published" ? (
        <button type="button" className="btn btn-whats btn-sm" disabled={pending} onClick={() => go("published")}>
          Publicar
        </button>
      ) : (
        <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => go("archived")}>
          Arquivar (vendida)
        </button>
      )}
    </>
  );
}
