"use client";

import { useState } from "react";
import { productMessage, waLink } from "@/lib/whatsapp";
import { IconWhats } from "../icons";

export function ProductInquiry({
  whatsapp,
  name,
  productRef,
  url,
  colors,
  sizes,
}: {
  whatsapp: string | null;
  name: string;
  productRef: string;
  url: string;
  colors: string[];
  sizes: string[];
}) {
  const [color, setColor] = useState<string | undefined>(colors.length === 1 ? colors[0] : undefined);
  const [size, setSize] = useState<string | undefined>(sizes.length === 1 ? sizes[0] : undefined);
  const href = waLink(whatsapp, productMessage({ name, ref: productRef, url, color, size }));

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      {colors.length ? (
        <div className="option-group" role="group" aria-labelledby="opt-cor">
          <span id="opt-cor" className="label">
            Cor{color ? `: ${color}` : ""}
          </span>
          <div className="chips">
            {colors.map((c) => (
              <button key={c} type="button" className="chip" aria-pressed={color === c} onClick={() => setColor(color === c ? undefined : c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {sizes.length ? (
        <div className="option-group" role="group" aria-labelledby="opt-tam">
          <span id="opt-tam" className="label">
            Tamanho{size ? `: ${size}` : ""}
          </span>
          <div className="chips">
            {sizes.map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={size === s} onClick={() => setSize(size === s ? undefined : s)}>
                {s}
              </button>
            ))}
          </div>
          <p className="note">Tamanhos cadastrados pela loja. A disponibilidade é confirmada no atendimento.</p>
        </div>
      ) : null}
      {href ? (
        <a className="btn btn-whats btn-block" href={href} target="_blank" rel="noopener noreferrer">
          <IconWhats /> Consultar pelo WhatsApp
        </a>
      ) : (
        <p className="note">Atendimento pelo WhatsApp em breve.</p>
      )}
      <p className="note">Você revisa a mensagem antes de enviar. Nada é enviado automaticamente.</p>
    </div>
  );
}
