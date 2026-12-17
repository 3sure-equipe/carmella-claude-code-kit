import type { Metadata } from "next";
import Link from "next/link";
import { IconArrow, IconWhats } from "@/components/icons";
import { ProductCard } from "@/components/site/ProductCard";
import { OCCASIONS, STYLES, labelOf } from "@/lib/site-types";
import { waLink } from "@/lib/whatsapp";
import { listPublishedProducts } from "@/server/catalog";
import { getSettings, pub } from "@/server/settings";

export const metadata: Metadata = {
  title: "Descubra seu look",
  description: "Curadoria Carmella: escolha a ocasião e o estilo e veja uma seleção de peças da loja.",
  alternates: { canonical: "/curadoria" },
};

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function CuradoriaPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ocasiao = typeof sp.ocasiao === "string" && OCCASIONS.some((o) => o.value === sp.ocasiao) ? sp.ocasiao : undefined;
  const estiloRaw = typeof sp.estilo === "string" ? sp.estilo : undefined;
  const estilo = estiloRaw && (estiloRaw === "todos" || STYLES.some((s) => s.value === estiloRaw)) ? estiloRaw : undefined;
  const s = (await getSettings());

  let results: Awaited<ReturnType<typeof listPublishedProducts>> = [];
  let relaxed = false;
  if (ocasiao && estilo) {
    results = (await listPublishedProducts({ occasion: ocasiao, style: estilo === "todos" ? undefined : estilo }));
    if (!results.length && estilo !== "todos") {
      results = (await listPublishedProducts({ occasion: ocasiao }));
      relaxed = results.length > 0;
    }
  }
  const whats = waLink(
    pub(s.whatsapp),
    ocasiao
      ? `Olá, Carmella! Estou procurando um look para ${labelOf(OCCASIONS, ocasiao).toLowerCase()}${estilo && estilo !== "todos" ? `, estilo ${labelOf(STYLES, estilo).toLowerCase()}` : ""}. Podem me ajudar?`
      : "Olá, Carmella! Gostaria de uma ajuda para montar um look.",
  );
  const step = !ocasiao ? 1 : !estilo ? 2 : 3;

  return (
    <>
      <header className="page-head">
        <div className="wrap">
          <p className="eyebrow">Curadoria Carmella</p>
          <h1>
            Descubra <em className="display-italic">seu look</em>
          </h1>
          <p className="lede">Duas perguntas rápidas e uma seleção feita com as peças cadastradas pela loja.</p>
        </div>
      </header>
      <div className="wrap quiz">
        <ol className="chips" aria-label="Etapas" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {["Ocasião", "Estilo", "Seleção"].map((label, i) => (
            <li key={label} className={`chip${step === i + 1 ? " is-on" : ""}`} aria-current={step === i + 1 ? "step" : undefined}>
              {i + 1}. {label}
            </li>
          ))}
        </ol>

        <section className="quiz-step" aria-labelledby="q1">
          <h2 id="q1">Para qual ocasião?</h2>
          <div className="quiz-options">
            {OCCASIONS.map((o) => (
              <Link
                key={o.value}
                href={`/curadoria?ocasiao=${o.value}`}
                className="quiz-option"
                aria-pressed={ocasiao === o.value}
                scroll={false}
                style={{ textDecoration: "none" }}
              >
                {o.label}
              </Link>
            ))}
          </div>
        </section>

        {ocasiao ? (
          <section className="quiz-step" aria-labelledby="q2">
            <h2 id="q2">E qual estilo combina mais com você?</h2>
            <div className="quiz-options">
              {[...STYLES, { value: "todos", label: "Me surpreenda" }].map((st) => (
                <Link
                  key={st.value}
                  href={`/curadoria?ocasiao=${ocasiao}&estilo=${st.value}#selecao`}
                  className="quiz-option"
                  aria-pressed={estilo === st.value}
                  scroll={false}
                  style={{ textDecoration: "none" }}
                >
                  {st.label}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {ocasiao && estilo ? (
          <section id="selecao" className="quiz-step" aria-labelledby="q3" aria-live="polite">
            <h2 id="q3">
              Sua seleção para <em className="display-italic">{labelOf(OCCASIONS, ocasiao).toLowerCase()}</em>
            </h2>
            {relaxed ? <p className="note">Não há peças marcadas com esse estilo agora; mostramos as outras escolhas da loja para a ocasião.</p> : null}
            {results.length ? (
              <>
                <div className="product-grid cols-4">
                  {results.slice(0, 12).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
                <div className="hero-ctas">
                  {whats ? (
                    <a href={whats} className="btn btn-whats" target="_blank" rel="noopener noreferrer">
                      <IconWhats /> Pedir ajuda da equipe
                    </a>
                  ) : null}
                  <Link href="/looks" className="btn btn-ghost">
                    Ver looks prontos <IconArrow />
                  </Link>
                </div>
              </>
            ) : (
              <div className="empty">
                <h3>Ainda não há peças cadastradas para essa ocasião</h3>
                <p>A equipe conhece cada arara e pode sugerir combinações pelo WhatsApp.</p>
                {whats ? (
                  <a href={whats} className="btn btn-whats" target="_blank" rel="noopener noreferrer">
                    <IconWhats /> Pedir sugestões
                  </a>
                ) : null}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </>
  );
}
