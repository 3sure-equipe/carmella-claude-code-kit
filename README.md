# Carmella Boutique — site e painel

Site institucional + catálogo interativo da **Carmella Boutique** (Cachoeira do Sul/RS), com painel privado
para as proprietárias gerenciarem peças, looks, dados da loja e, principalmente, **promoções**.

- Especificação permanente: [`.claude/skills/carmella-store/SKILL.md`](.claude/skills/carmella-store/SKILL.md)
- Guia de uso do painel (para as proprietárias): [`docs/GUIA-DO-PAINEL.md`](docs/GUIA-DO-PAINEL.md)
- Pesquisa e direção criativa: [`docs/PESQUISA-E-DIRECAO.md`](docs/PESQUISA-E-DIRECAO.md)
- Inventário de imagens e fotos a solicitar: [`docs/INVENTARIO-DE-IMAGENS.md`](docs/INVENTARIO-DE-IMAGENS.md)
- Dados a confirmar com a loja: [`docs/PENDENCIAS.md`](docs/PENDENCIAS.md)

## Stack

| Camada | Escolha | Por quê |
| --- | --- | --- |
| App | Next.js 16 (App Router, Server Actions), React 19, TypeScript | Um projeto só para site e painel; renderização no servidor, SEO e segurança. |
| Banco | Postgres: Supabase (plano gratuito) em produção; PGlite (Postgres embutido) no computador e nos testes | Mesmo SQL nos dois. Tabelas no schema `carmella` (fora da API pública do Supabase, com RLS ligado). Fotos (WebP) guardadas no próprio banco e servidas por `/media/…` com cache longo. Migrations versionadas em `src/server/db/migrations.ts`. |
| Imagens | `sharp` → WebP em 480/960/1600/2400 px | Fotos leves no celular sem alterar cor/proporção. Servidas por `/media/…` com cache imutável. |
| Autenticação | Sessões no banco + cookie `httpOnly`, senha com `scrypt` | Sem provedor pago. Verificação no servidor em toda página e ação do painel; limite de 5 tentativas/15 min. |
| Testes | Vitest | Regras de preço, datas/fuso, status, conflitos, repositório e upload. |

Sem custos recorrentes: nenhum SDK pago, nenhum rastreador, nenhum cookie de terceiros.

## Rodar localmente

Requisitos: **Node.js 22.13+** (testado com Node 26) e npm.

```bash
npm install
npm run db:migrate                     # sem DATABASE_URL: cria o banco local em data/pglite
npm run create-owner -- --email voce@exemplo.com --name "Seu nome"   # pede a senha no terminal
npm run dev                            # http://localhost:3000  ·  painel em /admin
```

Opcional, para ver o site preenchido durante o desenvolvimento:

```bash
npm run seed:demo              # 6 peças, 1 look e 1 promoção marcados como DEMONSTRAÇÃO
npm run seed:demo -- --remove  # apaga todos os itens de demonstração
npm run seed:apresentacao      # versão de apresentação: fotos reais do Instagram (em data/instagram) + preços de exemplo
```

Os itens de demonstração usam imagens abstratas (não são roupas), têm selo “Demonstração” no site,
ficam fora do sitemap e aparecem como pendência no painel até serem removidos.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run lint` | ESLint (regras do Next) |
| `npm run typecheck` | TypeScript sem emitir |
| `npm test` | Testes (Vitest) |
| `npm run check` | lint + typecheck + testes + build |
| `npm run db:migrate` | Aplica migrations pendentes |
| `npm run create-owner -- --email … --name … [--role admin]` | Cria usuária ou redefine a senha (pede a senha sem exibir; ou use `OWNER_PASSWORD`) |
| `npm run seed:demo [-- --remove]` | Dados de demonstração |
| `npm run seed:apresentacao` | Versão de apresentação com fotos reais (ver docs/PENDENCIAS.md) |
| `npm run import:sqlite [-- --from … --uploads …]` | Copia dados da versão antiga (SQLite + pasta de fotos) para o banco atual |

## Variáveis de ambiente

Veja [`.env.example`](.env.example):

- `DATABASE_URL` — **secreta.** Conexão do Postgres (Supabase, modo *Transaction pooler*). Sem ela, o site usa o banco local
  em `data/pglite` (só no computador; na Vercel o site se recusa a iniciar sem ela).
- `SITE_URL` — URL pública (SEO, sitemap, link enviado no WhatsApp). **Obrigatória em produção.**
- `NOINDEX=1` — opcional, tira o site dos buscadores (versão de apresentação).

Os scripts (`npm run …`) não leem `.env.local` sozinhos. Para rodá-los contra o Supabase:
`npx tsx --env-file=.env.local scripts/<script>.ts`.

## Estrutura

```
src/
  app/(site)/…          páginas públicas (início, peças, promoções, looks, curadoria, favoritos, a-carmella, visite, privacidade)
  app/admin/login       login
  app/admin/(painel)/…  painel protegido (promoções, peças, looks, categorias, dados da loja, fotos, conta)
  app/media/[file]      entrega das fotos otimizadas
  components/site|admin componentes
  lib/                  regras puras e compartilhadas (preço, fuso, status/conflito, validação, WhatsApp)
  server/               banco, autenticação, repositórios, Server Actions
  proxy.ts              barreira otimista do /admin (a checagem real é no servidor)
scripts/                migrate, create-owner, seed-demo
```

### Regras de promoção (resumo técnico)

- Fonte única do cálculo: `src/lib/pricing.ts` (usado na prévia do painel e no servidor).
  Percentual → `promo = round(original × (1 − p/100))` em centavos; preço fixo → percentual equivalente com 2 casas.
- Validação compartilhada: `src/lib/promotion-input.ts` (cliente para mensagens, servidor como autoridade) +
  `CHECK`s no banco (preço promocional > 0 e < original; fim > início).
- Datas digitadas em horário de Brasília (`America/Sao_Paulo`) e gravadas em UTC (`src/lib/time.ts`).
- Status gravado: rascunho, publicada, pausada, encerrada. Status efetivo calculado **a cada requisição**:
  publicada antes do início = agendada; depois do fim = expirada (nunca aparece como ativa).
- Não-empilhamento: uma peça não pode estar em duas promoções publicadas com períodos sobrepostos
  (checado ao publicar, ao salvar publicada e ao retomar).
- Encerrar mantém histórico; apagar só é permitido para rascunhos; “Duplicar” cria um rascunho.

## Publicar (deploy)

Produção: **Vercel** (projeto `carmella-boutique`, ligado ao GitHub) + **Supabase** (projeto `carmella`, São Paulo, plano gratuito).
Cada push na branch `main` publica o site. O que é alterado no painel fica salvo no Supabase.

Variáveis no projeto Vercel: `DATABASE_URL` (secreta), `SITE_URL`, `NOINDEX=1` (enquanto for apresentação).

Limites do plano gratuito do Supabase: o projeto **pausa depois de 7 dias sem acesso** (reativar em
*Restore* no painel do Supabase); 500 MB de banco. Cada foto enviada ocupa cerca de 0,5–1 MB (todas as versões).

Checklist antes de divulgar: definir `SITE_URL`; criar a usuária proprietária e remover a conta de teste; remover a
demonstração (`npm run seed:demo -- --remove`); confirmar os dados em *Dados da loja*; aprovar o texto *A Carmella*;
enviar logo e fotos autorizadas; tirar `NOINDEX`.

Backup: o plano gratuito do Supabase não guarda backups para restaurar. Para uma cópia, use
`pg_dump` com a `DATABASE_URL` (ou *Database → Backups* em planos pagos).
