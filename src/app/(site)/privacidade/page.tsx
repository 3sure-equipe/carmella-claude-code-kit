import type { Metadata } from "next";
import { getSettings, pub } from "@/server/settings";

export const metadata: Metadata = { title: "Privacidade", alternates: { canonical: "/privacidade" } };

export default async function PrivacyPage() {
  const s = (await getSettings());
  const email = pub(s.email);
  return (
    <>
      <header className="page-head">
        <div className="wrap">
          <p className="eyebrow">LGPD</p>
          <h1>Política de privacidade</h1>
          <p className="lede">Texto-base para revisão da Carmella. Atualizado em dezembro de 2026.</p>
        </div>
      </header>
      <div className="wrap section" style={{ paddingTop: "2.5rem" }}>
        <div className="prose">
          <h2 style={{ fontSize: "var(--step-2)" }}>O que este site coleta</h2>
          <p>
            Este site não tem cadastro de clientes, formulários, carrinho, pagamento, cookies de publicidade nem ferramentas de rastreamento.
          </p>
          <p>
            <strong>Favoritos:</strong> quando você salva uma peça, a lista fica guardada apenas no seu navegador (armazenamento local do
            aparelho). Ela não é enviada para a loja e você pode apagá-la a qualquer momento na página Favoritos ou limpando os dados do
            navegador.
          </p>
          <p>
            <strong>WhatsApp:</strong> os botões abrem o WhatsApp com uma mensagem sugerida. Nada é enviado sem você confirmar. A conversa
            passa a seguir as regras do WhatsApp e é usada pela loja somente para o seu atendimento.
          </p>
          <p>
            <strong>Mapas e Instagram:</strong> os links abrem serviços externos (Google Maps, Instagram), que têm suas próprias políticas.
            Não incorporamos esses serviços na página.
          </p>
          <p>
            <strong>Registros técnicos:</strong> o servidor de hospedagem pode registrar dados técnicos de acesso (como endereço IP) por
            segurança, pelo tempo exigido em lei.
          </p>
          <p>
            <strong>Painel da loja:</strong> apenas a equipe autorizada acessa o painel administrativo, com senha protegida por
            criptografia e cookie de sessão essencial.
          </p>
          <h2 style={{ fontSize: "var(--step-2)" }}>Seus direitos</h2>
          <p>
            Você pode pedir informações, correção ou exclusão de dados pessoais tratados pela loja
            {email ? (
              <>
                {" "}
                pelo e-mail <a href={`mailto:${email}`}>{email}</a>
              </>
            ) : (
              " pelos canais de atendimento da Carmella"
            )}
            .
          </p>
        </div>
      </div>
    </>
  );
}
