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
| Banco | SQLite via `node:sqlite` (nativo do Node ≥ 22.13) | Zero custo, zero serviço externo, arquivo único fácil de copiar/backup. Migrations versionadas em `src/server/db/migrations.ts`. |
| Imagens | `sharp` → WebP em 480/960/1600/2400 px | Fotos leves no celular sem alterar cor/proporção. Servidas por `/media/…` com cache imutável. |
| Autenticação | Sessões no banco + cookie `httpOnly`, senha com `scrypt` | Sem provedor pago. Verificação no servidor em toda página e ação do painel; limite de 5 tentativas/15 min. |
| Testes | Vitest | Regras de preço, datas/fuso, status, conflitos, repositório e upload. |

Sem custos recorrentes: nenhum SDK pago, nenhum rastreador, nenhum cookie de terceiros.

## Rodar localmente

Requisitos: **Node.js 22.13+** (testado com Node 26) e npm.

```bash
npm install
npm run db:migrate                     # cria data/carmella.db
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

## Variáveis de ambiente

Veja [`.env.example`](.env.example). Nenhuma é secreta:

- `SITE_URL` — URL pública (SEO, sitemap, link enviado no WhatsApp). **Obrigatória em produção.**
- `DATA_DIR` — pasta persistente do banco e das fotos (padrão `./data`).
- `DATABASE_PATH` — opcional, caminho do arquivo do banco.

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

O banco é um arquivo SQLite e as fotos ficam em disco, então a hospedagem precisa de **disco persistente**
(não funciona em hospedagem “serverless” como Vercel/Netlify sem trocar a camada de dados).

Opções sem custo ou de baixo custo, a decidir com a loja:

1. **VPS pequena** (ou servidor já contratado) com Node 22.13+: `npm ci && npm run build && npm start`
   atrás de um proxy HTTPS (Caddy/Nginx), `DATA_DIR` num diretório com backup.
2. **Plataformas com volume persistente** (Render, Railway, Fly.io etc.) — verificar preço atual do disco.
3. Migrar a camada de dados para Postgres gerenciado (ex.: Supabase, plano gratuito) e as fotos para um
   storage de objetos. Os acessos ao banco estão concentrados em `src/server/*`, o que facilita a troca.

Checklist antes de divulgar: definir `SITE_URL`; criar a usuária proprietária; remover a demonstração
(`npm run seed:demo -- --remove`); confirmar os dados em *Dados da loja*; aprovar o texto *A Carmella*;
enviar logo e fotos autorizadas; configurar backup diário de `DATA_DIR`.

Backup: copie a pasta `DATA_DIR` (com o servidor parado, ou use `sqlite3 carmella.db ".backup copia.db"`).

## Versão de apresentação na Vercel

Publicada em https://carmella-boutique.vercel.app (fora dos buscadores: `NOINDEX=1`).
A Vercel não tem disco persistente, então o site leva um retrato do banco e das fotos (`deploy-data/`),
copiado para `/tmp` quando o servidor inicia. **Mudanças feitas no painel publicado são temporárias**:
somem quando a Vercel reinicia o servidor. Para atualizar a apresentação, edite localmente e publique de novo:

```bash
npm run snapshot                       # gera deploy-data/ a partir do banco local
npx vercel deploy --prod               # publica
```

Variáveis no projeto Vercel: `DATA_DIR=/tmp/carmella`, `SEED_DATA_DIR=deploy-data`, `NOINDEX=1`, `SITE_URL`.
O projeto Vercel está ligado ao GitHub, mas `deploy-data/` fica fora do repositório (tem o hash da senha de teste
e fotos sem autorização registrada). Por isso o `ignoreCommand` do `vercel.json` pula os deploys vindos de push:
sem ele, cada push publicaria um site vazio. Os deploys continuam saindo do computador, com o comando acima.

Para o site definitivo, use hospedagem com disco ou um banco na nuvem (ver “Publicar”).
