import Link from "next/link";
import type { SiteSettings } from "@/lib/site-types";
import { waLink } from "@/lib/whatsapp";
import { pub } from "@/server/settings";
import { NAV } from "./nav";

export function SiteFooter({ s }: { s: SiteSettings }) {
  const whats = waLink(pub(s.whatsapp));
  const address = pub(s.address);
  const hours = pub(s.hours);
  const insta = pub(s.instagram);
  const phone = pub(s.phone);
  const email = pub(s.email);
  return (
    <footer className="site-footer on-dark">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <p className="wordmark" aria-hidden="true">
              Carmella<small>Boutique</small>
            </p>
            <p className="footer-tagline">{s.tagline}</p>
          </div>
          <div>
            <h2>Explore</h2>
            <ul>
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href}>{n.label}</Link>
                </li>
              ))}
              <li>
                <Link href="/favoritos">Favoritos</Link>
              </li>
            </ul>
          </div>
          <div>
            <h2>Visite</h2>
            {address ? <p style={{ whiteSpace: "pre-line" }}>{address}</p> : <p className="pending-note">Endereço e horário em breve aqui. Fale com a loja pelo WhatsApp.</p>}
            {hours ? <p style={{ whiteSpace: "pre-line", marginTop: "0.75rem", opacity: 0.8 }}>{hours}</p> : null}
          </div>
          <div>
            <h2>Contato</h2>
            <ul>
              {whats ? (
                <li>
                  <a href={whats} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                </li>
              ) : null}
              {phone ? <li>{phone}</li> : null}
              {email ? (
                <li>
                  <a href={`mailto:${email}`}>{email}</a>
                </li>
              ) : null}
              {insta ? (
                <li>
                  <a href={insta} target="_blank" rel="noopener noreferrer">
                    Instagram
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>
        <div className="footer-note">
          <span>© {new Date().getFullYear()} {s.storeName} · Cachoeira do Sul/RS</span>
          <Link href="/privacidade">Privacidade</Link>
        </div>
      </div>
    </footer>
  );
}
