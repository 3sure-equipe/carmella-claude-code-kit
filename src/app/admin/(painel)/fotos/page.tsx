import type { Metadata } from "next";
import { MediaMetaForm } from "@/components/admin/MediaMetaForm";
import { requireUser } from "@/server/auth";
import { listAllMedia } from "@/server/media";
import { mediaUrl } from "@/server/media-url";

export const metadata: Metadata = { title: "Fotos" };

export default async function MediaInventory() {
  await requireUser();
  const media = (await listAllMedia());
  return (
    <>
      <div className="admin-head">
        <div>
          <h1>Fotos</h1>
          <p>Inventário de imagens: descrição para acessibilidade, origem e autorização de uso de cada arquivo enviado.</p>
        </div>
      </div>
      {media.length ? (
        <div className="list">
          {media.map((m) => (
            <article key={m.id} className="row" style={{ gridTemplateColumns: "120px 1fr" }}>
              <div className="ratio ratio-portrait">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={mediaUrl(m, 480)} alt={m.alt} />
              </div>
              <div style={{ display: "grid", gap: ".5rem" }}>
                <p className="row-meta">
                  <span>
                    {m.width}×{m.height}px
                  </span>
                  <span>{m.usage.length ? m.usage.join(" · ") : "Uso: dados da loja ou sem uso"}</span>
                  {!m.license ? <span style={{ color: "var(--ember)" }}>Autorização não registrada</span> : null}
                </p>
                <MediaMetaForm m={m} />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty" style={{ background: "#fff" }}>
          <h2>Nenhuma foto enviada</h2>
          <p>As fotos enviadas em Peças, Looks e Dados da loja aparecem aqui.</p>
        </div>
      )}
    </>
  );
}
