import { HeaderNav } from "@/components/site/HeaderNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Wordmark } from "@/components/site/Wordmark";
import { IconWhats } from "@/components/icons";
import { waLink } from "@/lib/whatsapp";
import { getOneMedia } from "@/server/media";
import { getSettings, pub } from "@/server/settings";

// Conteúdo vem do painel: renderiza a cada requisição (promoções expiram em tempo real).
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = (await getSettings());
  const logo = (await getOneMedia(s.logoMediaId));
  const whats = waLink(pub(s.whatsapp), "Olá, Carmella! Vim pelo site e gostaria de atendimento.");
  return (
    <>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      <header className="site-header">
        <div className="wrap bar">
          <Wordmark logo={logo} />
          <HeaderNav whatsHref={whats} wordmark={<Wordmark logo={logo} onDark />} />
        </div>
      </header>
      <main id="conteudo">{children}</main>
      <SiteFooter s={s} />
      {whats ? (
        <a className="whats-float" href={whats} target="_blank" rel="noopener noreferrer" aria-label="Conversar com a Carmella pelo WhatsApp">
          <IconWhats />
        </a>
      ) : null}
    </>
  );
}
