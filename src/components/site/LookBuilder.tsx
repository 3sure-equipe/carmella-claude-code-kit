"use client";

import Link from "next/link";
import { useState } from "react";
import { lookMessage, waLink } from "@/lib/whatsapp";
import { IconWhats } from "../icons";

type Item = { id: number; slug: string; name: string; ref: string; sizes: string[]; priceLabel: string; thumb: React.ReactNode };

export function LookBuilder({ title, items, whatsapp, url }: { title: string; items: Item[]; whatsapp: string | null; url: string }) {
  const [picked, setPicked] = useState<Record<number, boolean>>(() => Object.fromEntries(items.map((i) => [i.id, true])));
  const [sizes, setSizes] = useState<Record<number, string>>({});
  const chosen = items.filter((i) => picked[i.id]);
  const href = chosen.length
    ? waLink(whatsapp, lookMessage({ title, items: chosen.map((i) => ({ name: i.name, ref: i.ref, size: sizes[i.id] })), url }))
    : null;

  return (
    <div className="builder">
      {items.map((i) => (
        <div key={i.id} className="builder-item">
          <div className="ratio ratio-portrait">{i.thumb}</div>
          <div style={{ display: "grid", gap: ".6rem" }}>
            <label className="check">
              <input type="checkbox" checked={!!picked[i.id]} onChange={(e) => setPicked((s) => ({ ...s, [i.id]: e.target.checked }))} />
              {i.name}
            </label>
            <p className="note">
              {i.priceLabel} · <Link href={`/pecas/${i.slug}`}>ver peça</Link>
            </p>
            {i.sizes.length && picked[i.id] ? (
              <div className="chips" role="group" aria-label={`Tamanho de ${i.name}`}>
                {i.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="chip"
                    style={{ minHeight: 36, padding: "0.2em 0.9em" }}
                    aria-pressed={sizes[i.id] === s}
                    onClick={() => setSizes((x) => ({ ...x, [i.id]: x[i.id] === s ? "" : s }))}
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ))}
      <p className="note" aria-live="polite">
        {chosen.length} {chosen.length === 1 ? "peça selecionada" : "peças selecionadas"}
      </p>
      {href ? (
        <a className="btn btn-whats btn-block" href={href} target="_blank" rel="noopener noreferrer">
          <IconWhats /> Quero provar este look
        </a>
      ) : (
        <button type="button" className="btn btn-whats btn-block" disabled>
          <IconWhats /> Selecione ao menos uma peça
        </button>
      )}
    </div>
  );
}
