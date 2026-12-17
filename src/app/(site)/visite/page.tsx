import type { Metadata } from "next";
import { IconInstagram, IconPin, IconWhats } from "@/components/icons";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { StoreJsonLd } from "@/components/site/StoreJsonLd";
import { directionsUrl } from "@/lib/maps";
import { waLink } from "@/lib/whatsapp";
import { getMedia } from "@/server/media";
import { getSettings, pub } from "@/server/settings";

export const metadata: Metadata = {
  title: "Visite a loja",
  description: "Endereço, horário e contato da Carmella Boutique em Cachoeira do Sul/RS.",
  alternates: { canonical: "/visite" },
};

const NEEDED = [
  { title: "Fachada e entrada", hint: "Inclua a jabuticabeira, se ainda estiver lá." },
  { title: "Interior com araras", hint: "Luz natural, vista ampla." },
  { title: "Detalhes", hint: "Madeira, cortinas, provador." },
];

export default async function VisitPage() {
  const s = (await getSettings());
  const media = (await getMedia(s.storeMediaIds));
  const photos = s.storeMediaIds.map((id) => media.get(id)).filter((m) => !!m);
  const address = pub(s.address);
  const hours = pub(s.hours);
  const phone = pub(s.phone);
  const email = pub(s.email);
  const insta = pub(s.instagram);
  const shipping = pub(s.shipping);
  const whats = waLink(pub(s.whatsapp), "Olá, Carmella! Gostaria de combinar uma visita à loja.");

  return (
    <>
      <StoreJsonLd s={s} />
      <header className="page-head">
        <div className="wrap">
          <p className="eyebrow">Visite a loja</p>
          <h1>
            Venha <em className="display-italic">provar</em>
          </h1>
          <p className="lede">Atendimento de perto, com tempo para experimentar. Se preferir, combine o horário pelo WhatsApp.</p>
        </div>
      </header>
      <section className="section" style={{ paddingTop: "3rem" }}>
        <div className="wrap split">
          <dl className="info-list">
            <div>
              <dt>Endereço</dt>
              <dd>{address ?? <span className="pending-note">Em confirmação. Pergunte pelo WhatsApp como chegar.</span>}</dd>
            </div>
            <div>
              <dt>Horário</dt>
              <dd>{hours ?? <span className="pending-note">Em confirmação.</span>}</dd>
            </div>
            {phone ? (
              <div>
                <dt>Telefone</dt>
                <dd>{phone}</dd>
              </div>
            ) : null}
            {email ? (
              <div>
                <dt>E-mail</dt>
                <dd>
                  <a href={`mailto:${email}`}>{email}</a>
                </dd>
              </div>
            ) : null}
            {shipping ? (
              <div>
                <dt>Envios</dt>
                <dd>{shipping}</dd>
              </div>
            ) : null}
            <div className="hero-ctas">
              {whats ? (
                <a href={whats} className="btn btn-whats" target="_blank" rel="noopener noreferrer">
                  <IconWhats /> Combinar visita
                </a>
              ) : null}
              {address ? (
                <a href={directionsUrl(address)} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
                  <IconPin /> Abrir rota no mapa
                </a>
              ) : null}
              {insta ? (
                <a href={insta} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
                  <IconInstagram /> Instagram
                </a>
              ) : null}
            </div>
          </dl>
          <div className="ratio ratio-portrait">
            {photos[0] ? (
              <ResponsiveImage media={photos[0]} sizes="(min-width: 900px) 45vw, 100vw" priority />
            ) : (
              <PhotoPlaceholder title={NEEDED[0].title} hint={NEEDED[0].hint} />
            )}
          </div>
        </div>
      </section>
      <section className="wrap" aria-label="O espaço">
        <div className="gallery-strip">
          {(photos.length > 1 ? photos.slice(1, 4) : []).map((m) => (
            <div key={m.id} className="ratio ratio-land">
              <ResponsiveImage media={m} sizes="(min-width: 760px) 33vw, 50vw" />
            </div>
          ))}
          {photos.length <= 1
            ? NEEDED.slice(1).map((n) => (
                <div key={n.title} className="ratio ratio-land">
                  <PhotoPlaceholder title={n.title} hint={n.hint} />
                </div>
              ))
            : null}
        </div>
      </section>
    </>
  );
}
