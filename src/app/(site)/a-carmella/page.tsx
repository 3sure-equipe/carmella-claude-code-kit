import type { Metadata } from "next";
import Link from "next/link";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { IconArrow } from "@/components/icons";
import { getMedia } from "@/server/media";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = {
  title: "A Carmella",
  description: "A história da Carmella Boutique e de Carmen Staevie, em Cachoeira do Sul/RS.",
  alternates: { canonical: "/a-carmella" },
};

export default async function AboutPage() {
  const s = (await getSettings());
  const media = (await getMedia(s.aboutMediaIds));
  const photos = s.aboutMediaIds.map((id) => media.get(id)).filter((m) => !!m);
  // O texto histórico só vai ao ar depois de aprovado pelas proprietárias no painel.
  const paragraphs = s.aboutApproved ? s.aboutBody.split(/\n{2,}/).filter(Boolean) : [];

  return (
    <>
      <header className="page-head">
        <div className="wrap">
          <p className="eyebrow">A Carmella</p>
          <h1>{s.aboutApproved ? s.aboutTitle : <>Moda com <em className="display-italic">olhar pessoal</em></>}</h1>
        </div>
      </header>
      <section className="section">
        <div className="wrap split">
          <div className="ratio ratio-portrait">
            {photos[0] ? (
              <ResponsiveImage media={photos[0]} sizes="(min-width: 900px) 45vw, 100vw" priority />
            ) : (
              <PhotoPlaceholder title="Carmen Staevie" hint="Retrato autorizado da proprietária, de preferência na loja." />
            )}
          </div>
          <div style={{ display: "grid", gap: "1.75rem" }}>
            <p className="quote">“Menos é mais.”</p>
            {paragraphs.length ? (
              <div className="prose">
                {paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            ) : (
              <div className="prose">
                <p>
                  A Carmella Boutique é uma loja de moda feminina em Cachoeira do Sul, conduzida por Carmen Staevie, com curadoria pessoal
                  das peças e atendimento próximo.
                </p>
                <p className="note">A história completa da casa está sendo escrita com a Carmella e chega aqui em breve.</p>
              </div>
            )}
            <Link href="/visite" className="text-link">
              Conheça a loja <IconArrow width={16} />
            </Link>
          </div>
        </div>
      </section>
      {photos.length > 1 ? (
        <section className="wrap section" style={{ paddingTop: 0 }} aria-label="Fotos">
          <div className="gallery-strip">
            {photos.slice(1, 4).map((m) => (
              <div key={m.id} className="ratio ratio-portrait">
                <ResponsiveImage media={m} sizes="(min-width: 760px) 33vw, 50vw" />
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
