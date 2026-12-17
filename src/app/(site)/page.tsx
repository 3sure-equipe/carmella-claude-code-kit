import Link from "next/link";
import { IconArrow, IconPin, IconWhats } from "@/components/icons";
import { PhotoPlaceholder } from "@/components/PhotoPlaceholder";
import { ResponsiveImage } from "@/components/ResponsiveImage";
import { ProductCard } from "@/components/site/ProductCard";
import { StoreJsonLd } from "@/components/site/StoreJsonLd";
import { directionsUrl } from "@/lib/maps";
import { formatDay } from "@/lib/time";
import { OCCASIONS } from "@/lib/site-types";
import { waLink } from "@/lib/whatsapp";
import { listPublishedLooks, listPublishedProducts } from "@/server/catalog";
import { getMedia, getOneMedia } from "@/server/media";
import { listActivePromotionsPublic } from "@/server/promotions";
import { getSettings, pub } from "@/server/settings";

export default async function HomePage() {
  const s = (await getSettings());
  const hero = (await getOneMedia(s.heroMediaId));
  const storeMedia = (await getMedia(s.storeMediaIds));
  const storePhotos = s.storeMediaIds.map((id) => storeMedia.get(id)).filter((m) => !!m);
  const aboutMedia = (await getOneMedia(s.aboutMediaIds[0]));
  const whats = waLink(pub(s.whatsapp), "Olá, Carmella! Vim pelo site e gostaria de conhecer as novidades.");
  const promos = (await listActivePromotionsPublic());
  const promoProducts = (await listPublishedProducts({ promo: true }));

  let highlights = (await listPublishedProducts({ isNew: true, limit: 8 }));
  if (highlights.length < 4) {
    const more = (await listPublishedProducts({ limit: 8 })).filter((p) => !highlights.some((h) => h.id === p.id));
    highlights = [...highlights, ...more].slice(0, 8);
  }
  const looks = (await listPublishedLooks()).slice(0, 2);
  const address = pub(s.address);
  const hours = pub(s.hours);
  const soonestEnd = promos.length ? promos.reduce((a, b) => (a.endsAt < b.endsAt ? a : b)).endsAt : null;

  return (
    <>
      <StoreJsonLd s={s} />

      {/* Abertura */}
      <section className="hero on-dark" aria-labelledby="hero-title">
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="hero-mark" aria-hidden="true">
              Carmella
            </p>
            <h1 id="hero-title" className="hero-title">
              {s.heroTitle}
            </h1>
            <p className="hero-sub">{s.heroSubtitle}</p>
            <div className="hero-ctas">
              <Link href="/pecas" className="btn btn-light">
                Explorar as peças <IconArrow />
              </Link>
              {whats ? (
                <a href={whats} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
                  <IconWhats /> Falar no WhatsApp
                </a>
              ) : null}
            </div>
            <p className="hero-meta">
              <span>Moda feminina</span>
              <span>Cachoeira do Sul · RS</span>
            </p>
          </div>
          <div className="hero-media">
            {hero ? (
              <ResponsiveImage media={hero} sizes="(min-width: 900px) 50vw, 100vw" priority />
            ) : (
              <PhotoPlaceholder dark title="Foto de abertura" hint="Look em destaque ou fachada da loja, na vertical, em alta resolução." />
            )}
          </div>
        </div>
      </section>

      {/* Promoções ativas */}
      {promos.length && promoProducts.length ? (
        <section className="promo-band on-dark" aria-labelledby="promo-title">
          <div className="wrap">
            <div style={{ display: "grid", gap: "1.25rem", alignContent: "start" }}>
              <p className="eyebrow">Promoções no ar</p>
              <h2 id="promo-title">{promos.length === 1 ? promos[0].title : "Condições especiais"}</h2>
              {soonestEnd ? <p>Válido até {formatDay(soonestEnd)}.</p> : null}
              <div>
                <Link href="/promocoes" className="btn btn-light">
                  Ver todas as promoções <IconArrow />
                </Link>
              </div>
            </div>
            <div className="promo-scroller">
              {promoProducts.slice(0, 6).map((p) => (
                <ProductCard key={p.id} product={p} sizes="220px" />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Manifesto curto */}
      <section className="section">
        <div className="wrap intro-band">
          <p className="big">
            Peças escolhidas <em className="display-italic">uma a uma</em>, para vestir bem em qualquer ocasião.
          </p>
          <div style={{ display: "grid", gap: "1.25rem" }}>
            <p className="lede">
              Do básico que resolve o dia ao vestido do casamento: a Carmella combina curadoria e atendimento de perto, como sempre
              foi na loja.
            </p>
            <Link href="/a-carmella" className="text-link">
              Conheça a Carmella <IconArrow width={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Novidades / curadoria */}
      <section className="section" style={{ paddingTop: 0 }} aria-labelledby="novidades-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">
                <span className="num">Nº 01</span>Na arara agora
              </p>
              <h2 id="novidades-title">Novidades e escolhas da casa</h2>
            </div>
            {highlights.length ? (
              <Link href="/pecas" className="text-link">
                Ver todas as peças <IconArrow width={16} />
              </Link>
            ) : null}
          </div>
          {highlights.length ? (
            <div className="product-grid cols-4">
              {highlights.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <h3>As peças estão chegando ao site</h3>
              <p>Enquanto montamos o catálogo, as novidades seguem no Instagram e no atendimento pelo WhatsApp.</p>
              {whats ? (
                <a href={whats} className="btn btn-whats" target="_blank" rel="noopener noreferrer">
                  <IconWhats /> Pedir as novidades
                </a>
              ) : null}
            </div>
          )}
        </div>
      </section>

      {/* Descubra seu look */}
      <section className="section curadoria-band" aria-labelledby="curadoria-title">
        <div className="wrap split">
          <div style={{ display: "grid", gap: "1.25rem" }}>
            <p className="eyebrow">
              <span className="num">Nº 02</span>Curadoria Carmella
            </p>
            <h2 id="curadoria-title" style={{ fontSize: "var(--step-4)" }}>
              Para onde você vai <em className="display-italic">vestida de Carmella?</em>
            </h2>
            <p className="lede">Escolha a ocasião e receba uma seleção feita com as peças disponíveis no site.</p>
          </div>
          <nav aria-label="Ocasiões" className="chips">
            {OCCASIONS.map((o) => (
              <Link key={o.value} href={`/curadoria?ocasiao=${o.value}`} className="chip">
                {o.label}
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {/* Lookbook */}
      {looks.length ? (
        <section className="section" aria-labelledby="looks-title">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="eyebrow">
                  <span className="num">Nº 03</span>Lookbook
                </p>
                <h2 id="looks-title">Looks montados na loja</h2>
              </div>
              <Link href="/looks" className="text-link">
                Ver lookbook <IconArrow width={16} />
              </Link>
            </div>
            <div className="look-grid">
              {looks.map((l) => (
                <article key={l.id} className="card">
                  <div className="ratio ratio-tall">
                    {l.media ? (
                      <ResponsiveImage media={l.media} sizes="(min-width: 760px) 45vw, 100vw" />
                    ) : (
                      <PhotoPlaceholder title={l.title} hint="Foto do look completo" />
                    )}
                  </div>
                  <h3 className="card-title" style={{ fontSize: "var(--step-2)" }}>
                    <Link href={`/looks/${l.slug}`} className="card-link">
                      {l.title}
                    </Link>
                  </h3>
                  <p className="card-meta">{l.products.length} peças · monte e consulte pelo WhatsApp</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* História */}
      <section className="section" aria-labelledby="historia-title">
        <div className="wrap split reverse">
          <div className="ratio ratio-portrait">
            {aboutMedia ? (
              <ResponsiveImage media={aboutMedia} sizes="(min-width: 900px) 45vw, 100vw" />
            ) : (
              <PhotoPlaceholder title="Carmen na loja" hint="Retrato autorizado da proprietária ou da equipe." />
            )}
          </div>
          <div style={{ display: "grid", gap: "1.5rem" }}>
            <p className="eyebrow">
              <span className="num">Nº 04</span>A Carmella
            </p>
            <h2 id="historia-title" className="quote">
              “Menos é mais” — um olhar que se reconhece em cada arara.
            </h2>
            <p className="lede">Uma boutique de curadoria pessoal, conduzida por Carmen Staevie em Cachoeira do Sul.</p>
            <Link href="/a-carmella" className="text-link">
              Ler a história <IconArrow width={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Visite */}
      <section className="section visit-band on-dark" aria-labelledby="visite-title">
        <div className="wrap split">
          <div style={{ display: "grid", gap: "1.5rem" }}>
            <p className="eyebrow" style={{ color: "rgba(248,243,235,.7)" }}>
              <span className="num" style={{ color: "var(--leaf)" }}>
                Nº 05
              </span>
              Visite a loja
            </p>
            <h2 id="visite-title" style={{ fontSize: "var(--step-4)" }}>
              Venha provar. <em className="display-italic">A casa é sua.</em>
            </h2>
            <dl className="info-list">
              <div>
                <dt>Endereço</dt>
                <dd>{address ?? <span className="pending-note">Endereço em confirmação — pergunte pelo WhatsApp.</span>}</dd>
              </div>
              {hours ? (
                <div>
                  <dt>Horário</dt>
                  <dd>{hours}</dd>
                </div>
              ) : null}
            </dl>
            <div className="hero-ctas">
              {address ? (
                <a className="btn btn-light" href={directionsUrl(address)} target="_blank" rel="noopener noreferrer">
                  <IconPin /> Como chegar
                </a>
              ) : null}
              <Link href="/visite" className="btn btn-ghost">
                Conhecer o espaço <IconArrow />
              </Link>
            </div>
          </div>
          <div className="ratio ratio-land">
            {storePhotos[0] ? (
              <ResponsiveImage media={storePhotos[0]} sizes="(min-width: 900px) 45vw, 100vw" />
            ) : (
              <PhotoPlaceholder dark title="O espaço da loja" hint="Interior com araras, madeira e luz natural." />
            )}
          </div>
        </div>
      </section>
    </>
  );
}
