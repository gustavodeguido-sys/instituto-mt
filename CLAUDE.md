# CLAUDE.md — Instituto Mais Transplantes

Dashboard administrativo da casa de apoio do Instituto Mais Transplantes, que hospeda
pacientes transplantados (pré e pós-transplante) e seus acompanhantes. Os gestores usam
o painel para acompanhar hospedagem, finanças, reuniões e relatórios.

**O sistema está em produção** (VPS com Docker Compose, ver `deploy/README.md`), com
dados reais de pacientes. Toda mudança segue o fluxo da seção
[Mudanças com o sistema no ar](#mudanças-com-o-sistema-no-ar).

Idioma do projeto: **português (pt-BR)** em código de domínio, comentários, textos de UI e
mensagens de commit.

## Estrutura do repositório

```
instituto-mais-transplantes/
├── frontend/            React + Vite + Tailwind v4 + shadcn (PWA)
├── backend/             Spring Boot 4 + PostgreSQL + Flyway
├── deploy/              Caddyfile, backup.sh e README.md (guia de deploy)
├── docker-compose.yml   produção: db (Postgres 18) + backend + web (Caddy)
└── .env.example         modelo do .env do servidor (o .env nunca vai para o git)
```

**Git:** monorepo — o repositório de trabalho é a raiz **`instituto-mais-transplantes/`**
(branch principal `main`, remoto `origin` = `gustavodeguido-sys/instituto-mt` no GitHub),
com `frontend/` e `backend/` dentro. Existe também um repositório antigo em
`C:/Users/cliente/Documents/projetos/` (branch `master`) que engloba esta pasta:
**não usar** — comandos git (stash, checkout) rodados lá reescrevem os arquivos do projeto.

## Comandos

Frontend (rodar dentro de `frontend/`):

```bash
npm run dev       # Vite em http://localhost:5173 (proxy /api → localhost:8080)
npm run build     # tsc -b && vite build  (é o type-check do projeto)
npm run lint      # oxlint
npm run build && npm run preview   # testar o PWA (service worker não roda no dev)
npx shadcn@latest add <componente>   # instala componente em src/components/ui
```

Backend (rodar dentro de `backend/`, com o PostgreSQL local ligado):

```bash
./mvnw spring-boot:run   # API em http://localhost:8080 (Swagger em /swagger-ui.html)
./mvnw test              # sobe o contexto contra o banco local (confere conexão + Flyway)
```

Sistema completo como em produção (na raiz, com Docker Desktop e um `.env` com
`DOMINIO=http://localhost`): `docker compose up -d --build` → `http://localhost`.

Ambiente de desenvolvimento: Windows. No frontend não há testes automatizados; no backend
só o teste de contexto (`BackendApplicationTests`).

---

## Mudanças com o sistema no ar

1. **Branch por mudança**, criada a partir da `main` atualizada:
   `git switch main && git pull && git switch -c feat/<assunto>` (ou `fix/…`, `docs/…`).
   A `main` é o que está (ou vai para) produção: nada entra nela sem estar testado.
2. **Testar localmente** antes de abrir PR: `npm run build` + `npm run lint` no front,
   `./mvnw test` no back, e usar a tela de verdade (`npm run dev` + `spring-boot:run`).
   Mudança grande ou de infraestrutura: testar também com `docker compose` local.
3. **Pull Request** para a `main` (`gh pr create`), revisar o diff, fazer merge.
4. **Deploy** no servidor (ver `deploy/README.md`): `./deploy/backup.sh` → `git pull` →
   `docker compose up -d --build` → conferir `docker compose logs -f backend`.

Regras para não quebrar produção:
- **Migrations (Flyway)**: nunca editar uma `V*.sql` já aplicada (muda o checksum e o
  backend não sobe). Toda alteração de banco é uma migration nova (`V7__…`, `V8__…`).
  Preferir mudanças **aditivas**: coluna nova anulável ou com `DEFAULT`, em vez de
  renomear/apagar. Não existe "desfazer" automático: para voltar atrás, restaurar o
  backup ou escrever outra migration.
- **API aditiva**: o PWA pode manter uma versão antiga do front aberta por um tempo.
  Campo novo no JSON tudo bem; remover/renomear campo ou rota exige que o front novo já
  esteja no ar antes (ou manter os dois por um tempo).
- `ddl-auto=validate`: se a entidade JPA não bater com a tabela, o backend **não sobe**.
  Entidade e migration mudam juntas, no mesmo PR.
- **Dados de pacientes (LGPD)**: planilhas, dumps e backups com dados reais **nunca** vão
  para o git, nem para migrations (migration só cria estrutura e dados de referência,
  como os quartos). Importações de dados reais rodam no servidor, a partir de arquivo
  fora do repositório.
- Commits só com pedido explícito. Segredos ficam no `.env` do servidor e no
  `application-local.properties` da máquina (ambos fora do git).

---

## Frontend

### Stack
- React 19, TypeScript ~6 (strict: `noUnusedLocals`, `noUnusedParameters`,
  `verbatimModuleSyntax` → use `import type` para tipos), Vite 8.
- Tailwind CSS v4 via `@tailwindcss/vite` (sem `tailwind.config`; tema em `src/index.css`).
- shadcn com estilo **`base-nova`**, construído sobre **`@base-ui/react`** (NÃO Radix).
- `react-router-dom` v7 (`BrowserRouter` em `main.tsx`, `<Routes>` em `App.tsx`).
- `lucide-react` para ícones, `recharts` para gráficos (via `components/ui/chart.tsx`).
- `cn` vem do pacote `cn` (`import { cn } from "@/lib/utils"`).
- Alias `@/` → `src/`.

### Organização de pastas
```
src/
├── App.tsx              rotas (ver abaixo)
├── layouts/
│   ├── AppLayout        tela cheia: Sidebar + <main> cinza (rolável) com <Outlet/>;
│   │                    barra quem não tem sessão (→ "/") ou tem senha provisória (→ /trocar-senha)
│   └── RotaAdmin        envolve rotas só de admin (hoje /usuarios)
├── components/          compartilhados: Sidebar, SeletorMes, EstadoVazio, useMesSelecionado,
│   │                    AvisoAtualizacao (PWA), NovoHospedeBtn/CamposHospede (usados em
│   │                    Resumo e Hóspedes)…
│   └── ui/              componentes shadcn — gerados pelo CLI
├── pages/<modulo>/      uma pasta por tela
│   ├── <Modulo>Page.tsx
│   ├── <Modulo>Page.css estilos tipográficos da página (classe raiz .<modulo>-page)
│   ├── components/      componentes usados só por esse módulo
│   ├── rotulos.ts       mapas de rótulo/cor (quando houver)
│   └── utils.ts         formatação/helpers do módulo
├── lib/
│   ├── api.ts           wrapper de fetch: api<T>() e baixarArquivo() (token, erros)
│   ├── datas.ts         formatarData ('AAAA-MM-DD' → 'DD/MM/AAAA'), hojeIso
│   ├── mes.ts           funções de mês 'AAAA-MM'
│   ├── hospedes.ts      lerFormHospede, PACIENTE_VAZIO, limparDadosPaciente…
│   ├── texto.ts         normalizar (busca sem acento/caixa)
│   └── utils.ts         cn
├── services/<X>Service.ts   funções async que chamam a API via api()
└── types/<dominio>.ts       interfaces/tipos do domínio (contrato com a API)
```

Abas dentro de uma página (ex.: Hóspedes → "Hospedados agora" | "Histórico") usam
`tabs`, com a aba ativa na URL (`?aba=historico`) e cada aba num componente
`Aba<Nome>.tsx` em `components/` do módulo.

Rotas: `/` (login), `/trocar-senha` (fora do layout) e, dentro de `<AppLayout>`:
`/resumo`, `/hospedes`, `/financeiro`, `/reunioes`, `/relatorios`,
`/relatorios/:categoria` (`todos` = todas as categorias) e `/usuarios` (dentro de
`<RotaAdmin>`). Novo módulo = pasta em `pages/`, rota em `App.tsx` dentro de
`<AppLayout>` e item em `menuItems` de `components/Sidebar.tsx` (`somenteAdmin: true`
para itens de administrador).

### Autenticação no front
- `services/AuthService.ts`: `entrar`, `trocarSenha`, `sair`, `lerSessao`. O JWT fica no
  `localStorage` (`CHAVE_TOKEN` em `lib/api.ts`); `lerSessao()` lê id, nome, perfil
  (`'admin' | 'usuario'`) e `trocarSenha` do próprio token.
- O perfil no front só decide **o que mostrar**; quem protege é o backend (401/403).
- `api()` anexa `Authorization: Bearer …`; 401 com token → limpa e volta ao login.
  Erros viram `Error` com o `detail` do ProblemDetail (mostrar em toast ou `role="alert"`).
- Download de arquivo autenticado: `baixarArquivo(caminho, nomePadrao)`, nunca `<a href="/api/…">`.

### Convenções de código
- **Nomes em português**: `buscarHospedes`, `agendarReuniao`, `gerarRelatorio`,
  `carregando`, `erro`, `NovoHospede`, `ResumoHospedes`.
- Botões que abrem modal de cadastro: `Novo<Coisa>Btn.tsx` — `Dialog` controlado por
  `useState(open)`, `<form onSubmit>` com `Field`/`Label`/`Input`, e callback opcional
  (`onCadastrado`, `onAgendada`, `onLancar`…) para a página recarregar a lista.
  Edição em `Editar<Coisa>Dialog.tsx`; campos compartilhados entre os dois em
  `Campos<Coisa>.tsx`.
- Páginas: `export default function XPage()`; componentes menores: export nomeado.
  Arquivo de componente exporta só componentes (Fast Refresh): helpers vão para `.ts`.
- Tipos de criação derivados do tipo principal: `type NovaReuniao = Omit<Reuniao, 'id'>`.
- Mapas de rótulo/cor tipados com `Record<UnionType, …>` (ex.: `situacoes` em HospedesPage).
- **Comentários didáticos em português** explicando o porquê de hooks e decisões
  (`// useMemo: só recalcula quando…`). Manter esse estilo ao escrever código novo.

### Padrão de carregamento de dados em página
```tsx
const [dados, setDados] = useState<T[]>([])
const [carregando, setCarregando] = useState(true)
const [erro, setErro] = useState<string | null>(null)

useEffect(() => {
  let cancelado = false            // descarta resposta antiga se a dependência mudar
  buscarAlgo(param)
    .then((r) => { if (!cancelado) setDados(r) })
    .catch(() => { if (!cancelado) setErro('Não foi possível carregar …') })
    .finally(() => { if (!cancelado) setCarregando(false) })
  return () => { cancelado = true }
}, [param])
```
Toda lista/tabela deve tratar os 3 estados: **carregando**, **erro** (`role="alert"`) e
**vazio** (mensagem orientando o próximo passo). Buscas independentes vão em `Promise.all`.
Estado que deve sobreviver a reload/navegação fica na URL (ver `useMesSelecionado`, `?mes=AAAA-MM`).

### Datas e valores
- Datas trafegam como string `'AAAA-MM-DD'`; meses como `'AAAA-MM'`.
- Para exibir, **quebrar a string** (`formatarData` em `lib/datas.ts`) ou criar
  `new Date(ano, mes-1, dia)` — nunca `new Date('2026-10-19')`, que sofre com fuso horário.
- Formatação com `toLocaleDateString('pt-BR', …)`. Helpers em `lib/` ou `pages/*/utils.ts`.
- Dinheiro: **centavos inteiros** no contrato com a API (documentado no topo de
  `types/financeiro.ts`) e formatado só na exibição
  (`formatarReais` em `pages/financeiro/utils.ts`, via `Intl.NumberFormat` BRL).

### Visual / layout
Referência: Figma "Sistema IMT (cópia)", desenhado em 1440×1024. Os valores abaixo
estão calibrados para essa largura (ex.: `0.95vw` ≈ 14px em 1440px).

- **Telas internas em tela cheia** (`AppLayout`): wrapper `h-screen overflow-hidden
  bg-[#D8DEE7]`; sidebar à esquerda e `<main>` com o resto (`flex-1 min-h-0 min-w-0`,
  `px-[3.3vw] py-[3.9vh]`, `overflow-y-auto`). Nada de container flutuante nem
  gradiente aparecendo atrás. Páginas usam `flex min-h-0 flex-1 flex-col` para
  ocupar a altura, e listas/tabelas rolam por dentro.
- **Sidebar**: altura total, `w-[17.2vw] min-w-[180px]`, `bg-white`,
  `rounded-r-[2vw]` (cantos arredondados só do lado com espaço livre),
  `border-r border-[#17c4eb]` e sombra leve à direita. Itens `h-[4.7vh] min-h-10`,
  `rounded-[1.1vw]`, rótulo `text-[clamp(12px,1.05vw,16px)]`, ícone lucide
  `size-[clamp(16px,1.53vw,24px)] text-teal-700` (~22px). Ícones do menu vêm do
  `lucide-react`, não de arquivos em `/public`. No rodapé: "Conectado como",
  "Alterar senha" e "Sair".
- O gradiente verde-água (`#0bb8a9 → #05524b`) fica só na tela de login.
- Unidades de viewport: espaçamentos em `vw`/`vh`, fontes com `clamp()`. Escala de texto:
  | Uso | Classe | ≈ em 1440px |
  |---|---|---|
  | título da página (`h1`, uppercase) | `text-[clamp(1.5rem,2.2vw,2.5rem)]` | 32px |
  | título de card/seção | `text-[clamp(14px,1.15vw,20px)]` | 17px |
  | subtítulo da página, botões do cabeçalho | `text-[clamp(12px,0.95vw,15px)]` | 14px |
  | tabelas e listas | `text-[clamp(11px,0.9vw,14px)]` | 13px |
  | descrições, legendas | `text-[clamp(10px,0.82vw,13px)]` | 12px |
  | rótulos miúdos | `text-[clamp(10px,0.76vw,12px)]` | 11px |
- Cards: `bg-white rounded-[1.2vw] p-[1.4vw] shadow-sm`; células de tabela encostadas
  na borda do card usam `pl-[1.4vw]`/`pr-[1.4vw]`. Ícone de card: caixa
  `size-9 rounded-lg bg-emerald-50 text-emerald-600` com ícone `size-[18px]`.
- Acentos: `emerald-*` (ícones, filtros ativos, selos ok), `blue-600` (botão primário e
  links; é o token `primary` do shadcn, definido em `index.css`), `amber-*` (alerta),
  `#17c4eb` (borda da sidebar).
- Selos/badges: `rounded-md px-2 py-0.5 font-medium bg-<cor>-50 text-<cor>-700`.
- Títulos de página: `h1` + subtítulo cinza (tamanhos na tabela acima).
- CSS global que mexe em elementos (ex.: `button { font: inherit }`) vai dentro de
  `@layer base` no `index.css`. Fora da layer ele vence os utilitários do Tailwind.
- Foco acessível: `focus-visible:outline-2 focus-visible:outline-[#3569d4]`;
  usar `aria-label`, `aria-current`, `aria-pressed`, `aria-labelledby` como já feito.
- Gráficos: `components/ui/chart.tsx` (Recharts), como em
  `pages/financeiro/components/GraficoArrecadacoes.tsx` e
  `pages/hospedes/components/GraficoPacientesPorMes.tsx`. Uma série = uma cor só
  (`#059669`, emerald-600); número direto só no destaque (ex.: mês de pico); todo
  gráfico tem como ver os valores sem tooltip (tabela ou número ao lado da barra, como
  em `ListaRanking`); filtros numa linha acima dos gráficos que afetam.

### shadcn/ui (base-nova + Base UI)
Instalados: `alert-dialog`, `button`, `card`, `chart`, `dialog`, `field`, `input`, `label`,
`progress`, `select`, `separator`, `sonner`, `table`, `tabs`, `textarea`.
O `index.css` não define as variáveis de cor padrão do shadcn (`--muted`, `--background`,
`--popover`, `--accent`…): dar as cores via `className` no uso (ver as abas de
`HospedesPage`; nos Selects, `classeListaSelect`/`classeItemSelect` de
`components/estilosSelect.ts`).
O `<Toaster />` (sonner) já está montado no `App.tsx`; para avisos, use `toast()` de `sonner`.

**Diferenças em relação ao shadcn/Radix** (cuidado ao copiar exemplos da internet):
- Composição usa a prop **`render`**, não `asChild`:
  `<DialogTrigger render={<Button>…</Button>} />`,
  `<DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>`.
- Primitivos importados de `@base-ui/react/<componente>`.
- Variantes de `Button`: `default | outline | secondary | ghost | destructive | link`;
  tamanhos `xs | sm | default | lg | icon | icon-xs | icon-sm | icon-lg`.

Regras:
- Sempre preferir um componente shadcn a HTML cru estilizado. Se não estiver instalado,
  instalar com o CLI (`npx shadcn@latest add …`) em vez de escrever à mão.
- Não reescrever arquivos de `components/ui/`; customizar via `className` no uso.
- Componentes recomendados para o que falta:
  | Necessidade | Componente |
  |---|---|
  | listas de seleção nos formulários | `select` (já instalado; usar prop `items` p/ o `SelectValue` mostrar o rótulo) |
  | selos de situação/destaque | `badge` |
  | confirmação de exclusão | `alert-dialog` (já instalado) |
  | feedback de salvar/erro | `sonner` (toast) |
  | estado carregando | `skeleton` |
  | escolher data | `popover` + `calendar` |
  | paginação de tabelas | `pagination` |
  | filtros em abas / segmentos | `tabs` ou `toggle-group` |
  | ações por linha | `dropdown-menu` |
  | campos longos (pauta, ata) | `textarea` (já instalado) |
  | participantes | `avatar` |
  | gráficos | `chart` (Recharts) já instalado |

### PWA (uso só em computador)
- `vite-plugin-pwa` em `vite.config.ts`: manifest + service worker gerados no build
  (desligado no `npm run dev`; testar com `npm run build && npm run preview`).
- O service worker guarda **só a casca do front**. **Nunca** adicionar `runtimeCaching`
  para `/api`: são dados de saúde de pacientes (LGPD).
- `registerType: 'prompt'`: `components/AvisoAtualizacao.tsx` mostra um toast
  "Nova versão disponível → Atualizar" (checa a cada 1h). Como uma versão antiga pode
  ficar aberta por um tempo, mudanças na API devem ser **aditivas**.
- Ícones em `public/` gerados por `scripts/gerar-icones.ps1` a partir de `simbolo_imt.png`.

---

## Backend

### Stack
- Java 21 + **Spring Boot 4.1**, Maven, pasta `backend/`. Atenção ao copiar exemplos
  da internet (escritos para 3.x): starters são modulares (`spring-boot-starter-webmvc`,
  `spring-boot-starter-flyway`, `spring-boot-starter-security-oauth2-resource-server`)
  e o Jackson é o 3 (databind no pacote `tools.jackson`; as anotações `@JsonValue`/
  `@JsonCreator` continuam em `com.fasterxml.jackson.annotation`).
- Spring Data JPA (Hibernate com `ddl-auto=validate`, `open-in-view=false`), Bean
  Validation, PostgreSQL 18, **Flyway**, springdoc-openapi (Swagger só em dev),
  Apache POI (`poi-ooxml`) para exportar XLSX, Lombok (`@Getter`/`@Setter`; **nunca**
  `@Data` em entidade JPA).
- Configuração:
  - `application.properties`: comum, sem segredos. Perfil padrão `local`.
  - `application-local.properties`: banco e `jwt.segredo` da máquina (fora do git;
    modelo em `.example`). PostgreSQL 18 local na porta **5433**, banco `sistema_imt`.
  - `application-prod.properties`: tudo via variáveis de ambiente (`DB_URL`,
    `DB_USUARIO`, `DB_SENHA`, `JWT_SEGREDO`), Swagger desligado, relatórios em
    `/dados/relatorios` (volume Docker).
- "Hoje" no backend é `LocalDate.now()`; o container roda com
  `-Duser.timezone=America/Sao_Paulo`.

### Arquitetura (pacote por funcionalidade)
```
br.org.maistransplantes/
├── hospedes/    Paciente, Acompanhante, Hospedagem, Quarto (+ Repository), HospedeService,
│                HospedeController, dto/, enums/ (SituacaoClinica, SituacaoHospede)
├── financeiro/  Lancamento, EventoBeneficente, dto/, enums/
├── reunioes/    Reuniao, Participante, FormatoReuniao, dto/
├── relatorios/  ArquivoRelatorio; fontes/ (uma FonteRelatorio por categoria, @Component),
│                exportacao/ (ExportadorXlsx), enums/, dto/
├── captacao/    ContatoEmpresa (contatos com empresas, alimenta o relatório)
├── resumo/      tela Resumo (cards, hospedagens atuais, próximas chegadas)
├── auth/        login/JWT, Usuario, Perfil, AdminInicial (cria o 1º admin num banco vazio)
├── usuarios/    gestão de usuários (só ADMIN)
└── common/      SecurityConfig, TratadorDeErros, exceções (RegraNegocio, RecursoNaoEncontrado,
                 CredenciaisInvalidas)
```
- Controller → Service → Repository. Controllers só recebem/devolvem **DTOs** (`record`),
  nunca entidades JPA. Controllers usam `LocalDate.now()` e passam a data ao service.
- Validação com `@Valid` + anotações; erros em `ProblemDetail` pelo `TratadorDeErros`:
  `RegraNegocioException` → 422, `RecursoNaoEncontradoException` → 404, falha de `@Valid`
  → 400 com mapa `campos`, `CredenciaisInvalidasException` → 401.
- Ações que "encerram" algo não apagam: `POST /{id}/saida`, `/{id}/desativar` (histórico
  preservado).
- Nomes de tabela/coluna em `snake_case` no Postgres; JSON em `camelCase`.

### Segurança
- JWT HS256 assinado com `jwt.segredo` (`SecurityConfig`), sessão stateless.
  Claims: `sub` (id), `nome`, `perfil`, `trocarSenha`.
- `POST /api/auth/login` é público; `/api/auth/**` exige só estar logado (trocar senha
  com senha provisória); `/api/usuarios/**` e `DELETE /api/hospedes/historico/**`
  exigem `ADMIN`; todo o resto exige
  `ADMIN` ou `USUARIO`. Token com senha provisória não tem perfil → 403 até trocar.
- Usuário entra por **`login`** (minúsculo, não é e-mail), tem `perfil`
  (`ADMIN`/`USUARIO`), `ativo` e `trocar_senha`.

### Banco (Flyway, `src/main/resources/db/migration`)
| Migration | O que faz |
|---|---|
| V1 | tabelas: quarto, paciente, acompanhante, hospedagem, evento_beneficente, lancamento, participante, reuniao (+pauta/participantes), arquivo_relatorio, usuario |
| V2/V3 | quartos `'01'`–`'04'` (dado de referência) |
| V4 | contato_empresa (captação) |
| V5/V6 | usuario: `login`, `ativo`, `perfil`, `trocar_senha` |
| V7 | paciente: `uf`, `data_nascimento`, `tipo_transplante` opcional; hospedagem: quarto e situação opcionais só se encerrada |
| V8 | `tipo_transplante` vira lista fixa: `FIGADO`, `RIM`, `INTESTINO`, `PANCREAS`, `MULTIPLO` |

Modelo de hóspedes: `paciente` (nome, tipo_transplante, telefone, cidade_origem, uf,
data_nascimento) → `hospedagem` (uma estadia: paciente, acompanhante NOT NULL, quarto,
data_entrada, data_saida_prevista, data_saida, situacao_clinica). `data_saida NULL` =
ainda hospedado; `data_entrada` futura = próxima hospedagem. Um paciente pode ter várias
hospedagens e vários acompanhantes (`acompanhante.paciente_id`).
- Quarto e situação clínica podem ser `NULL` **só em hospedagem encerrada** (histórico
  importado da planilha; CHECK `ck_hospedagem_em_andamento_completa`). Código que lista
  hospedagens em andamento pode usar `getQuarto()`; código que lê o histórico trata `null`.
- Idade não é guardada: calcular a partir de `data_nascimento`.
- **Paciente que volta reaproveita o cadastro**: os formulários enviam `pacienteId`
  (escolhido em "Já passou pela casa?", `components/CamposPaciente`), e o service
  reaproveita também o acompanhante de mesmo nome (sem acento/caixa). Não criar paciente
  novo a cada estadia: as estatísticas contam pacientes distintos.
- O histórico de out/2025 em diante veio da planilha "CONTROLE DE HOSPEDAGEM 2026" pelo
  script `deploy/importacao-hospedes/` (uma vez só; ver o README de lá).

- Tipo de transplante é **lista fixa** (enum `TipoTransplante` ↔ `TIPOS_TRANSPLANTE` no
  TS, rótulos em `ROTULOS_TIPO_TRANSPLANTE` de `lib/hospedes.ts`): órgãos da divisão do
  aparelho digestivo + rim; `multiplo` = mais de um órgão. Novo tipo = constante no enum,
  no array do TS, rótulo e nova migration alterando o CHECK.

Próxima migration livre: **V9**.

### Contrato com o frontend
Os tipos em `frontend/src/types/*.ts` **são o contrato**: os DTOs Java geram exatamente
esse JSON. Ao mudar um, atualizar o outro (no mesmo PR).
- `LocalDate` → `"AAAA-MM-DD"`, `YearMonth` → `"AAAA-MM"`, `LocalTime` → `"HH:mm"`.
- Enums do TS são kebab-case (`'pre-transplante'`, `'internado-hc'`, `'estoque-alimentos'`)
  ou minúsculos (`'admin'`): no Java, enum com `@JsonValue`/`@JsonCreator` (ver
  `CategoriaRelatorio`, `Perfil`). No banco fica o `name()` do enum (`@Enumerated(STRING)`).
- Campos opcionais do TS (`string | null`) → `null` no JSON, não omitidos.
- Endpoints (todos sob `/api`):
  - `POST /auth/login`, `POST /auth/trocar-senha`
  - `GET /dashboard/resumo`
  - `GET /hospedes`, `GET /hospedes/resumo`, `POST /hospedes`, `PUT /hospedes/{id}`,
    `POST /hospedes/{id}/saida` (corpo opcional `{ dataSaida }`; sem ele = hoje)
    (estadias em andamento)
  - `GET /hospedes/historico`, `POST /hospedes/historico` (estadia que já terminou: é o
    "Adicionar hóspede" com "Já saiu da casa" marcado),
    `PUT /hospedes/historico/{id}` (completa nascimento, origem, tipo e situação e corrige
    as datas; `dataEntrada`/`dataSaida` null = mantém),
    `DELETE /hospedes/historico/{id}` (só ADMIN; exclui estadia encerrada lançada por
    engano e, se ficarem sem estadias, o paciente/acompanhante dela)
  - `GET /hospedes/pacientes` (pacientes cadastrados, para sugerir quem volta)
  - `GET /hospedes/estatisticas?inicio=AAAA-MM&fim=AAAA-MM` (opcionais; aba Estatísticas,
    calculada em `EstatisticasHospedesService`)
  - `GET /financeiro?mes=`, `POST /financeiro/lancamentos`, `GET /financeiro/exportar?mes=`
  - `GET /reunioes`, `GET /reunioes/passadas?limite=`, `POST /reunioes`, `PUT /reunioes/{id}`
  - `GET /relatorios/categorias?mes=`, `GET /relatorios?limite=`,
    `GET /relatorios?mes=&categoria=`, `POST /relatorios`, `GET /relatorios/{id}/download`
  - `GET /captacao?mes=`, `POST /captacao`
  - `GET /usuarios`, `POST /usuarios`, `PUT /usuarios/{id}`,
    `POST /usuarios/{id}/desativar|reativar|redefinir-senha` (só ADMIN)
- Em dev, o Vite repassa `/api` para `localhost:8080` (`server.proxy`); em produção,
  o Caddy faz o mesmo. Não há CORS liberado.

---

## Deploy (resumo; detalhes em `deploy/README.md`)
- 3 containers (`docker-compose.yml`): `db` (Postgres 18, sem porta exposta), `backend`
  (perfil `prod`, sem porta exposta) e `web` (Caddy: front + HTTPS automático +
  `/api` → backend; únicas portas abertas, 80/443).
- Volumes: `pgdata` (banco), `relatorios` (arquivos gerados), `caddy_data`/`caddy_config`.
  **Nunca** `docker compose down -v` em produção.
- O Flyway aplica migrations novas sozinho quando o backend sobe.
- `deploy/backup.sh`: `pg_dump` + relatórios em `backups/` (cron diário, guarda 30 dias).
  Rodar manualmente antes de todo deploy.
- O build do backend no Docker usa `-DskipTests`: rodar `./mvnw test` localmente antes.

## Como trabalhar neste projeto
- Seguir o fluxo de [Mudanças com o sistema no ar](#mudanças-com-o-sistema-no-ar)
  (branch → testes locais → PR → deploy com backup).
- Antes de concluir mudanças no front, rodar `npm run build` e `npm run lint` em
  `frontend/`; no back, `./mvnw test` em `backend/`.
- Manter o padrão existente (nomes em PT, comentários explicativos, estados de
  carregando/erro/vazio, layout em vw/vh/clamp) em vez de introduzir novos estilos.
- Não fazer commit sem pedido explícito.
