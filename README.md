# Skillproof

Plataforma de certificacao tecnica com IA. A plataforma combina teoria,
code challenge em um repositorio do GitHub e defesa tecnica para emitir um
certificado assinado e verificavel.

Projeto de hackathon feito por: Caio Seniuk, Vandilson Brito e Matheus
Costabeber.

## Estrutura do repositorio

```text
.
├── apps/
│   ├── ai/                  # FastAPI; validacao e chamadas ao modelo de IA
│   │   ├── app/             # Endpoints, schemas e clientes LLM
│   │   └── tests/           # Testes com FakeLLM
│   ├── api/                 # NestJS, Prisma e pg-boss
│   │   ├── prisma/          # Schema e dados
│   │   ├── src/             # Modulos por dominio da API
│   │   └── test/            # Testes e2e e de contrato
│   └── web/                 # Next.js; interface e componentes
│       ├── messages/        # Traducoes pt-BR e en
│       └── src/
│           ├── app/         # Rotas do App Router
│           ├── components/  # Componentes compartilhados
│           ├── features/    # Funcionalidades por dominio
│           ├── hooks/       # Hooks React
│           ├── i18n/        # Localizacao e mensagens
│           └── lib/         # Utilitarios compartilhados
├── docs/
│   ├── contracts/           # Contratos OpenAPI fonte da verdade
│   └── prd.md               # Resumo de produto
├── design/
│   ├── exports/             # Exportacoes das telas e estados
│   ├── generator/           # Scripts do gerador FigCraft
│   └── skillproof.figcraft  # Fonte visual
├── packages/
│   ├── api-client/          # Cliente TypeScript gerado da API
│   ├── ai-client/           # Cliente TypeScript gerado da IA
│   └── config/              # TypeScript, ESLint e Prettier compartilhados
└── .specs/
    ├── STATE.md             # Decisoes de arquitetura e handoff
    └── features/
        └── certification-platform/
            ├── spec.md      # Requisitos com IDs
            ├── design.md    # Arquitetura e dados
            ├── tasks.md     # Plano de implementacao
            └── context.md   # Decisoes com o contexto da equipe
```

Os diretorios `content/`, `templates/` e `infra/` aparecem no plano original,
mas ainda nao existem neste repositorio. Eles devem ser adicionados somente
quando as fases correspondentes forem implementadas:

- `content/`: questoes, desafios e rubricas por trilha.
- `templates/`: repositorios-template e grader.
- `infra/`: deploy da Azure e ambiente Docker de desenvolvimento.

## Documentacao

- [`CLAUDE.md`](CLAUDE.md): fontes da verdade e regras do projeto.
- [`.specs/STATE.md`](.specs/STATE.md): decisoes arquiteturais e handoff.
- [`docs/prd.md`](docs/prd.md): resumo de produto.
- [`.specs/features/certification-platform/spec.md`](.specs/features/certification-platform/spec.md):
  especificacao funcional.
- [`.specs/features/certification-platform/design.md`](.specs/features/certification-platform/design.md):
  arquitetura e modelos.
- [`docs/contracts/README.md`](docs/contracts/README.md): uso dos contratos
  OpenAPI.

## Desenvolvimento

Requisitos: Node.js 22 ou superior, pnpm e uv.

```bash
pnpm install
pnpm mock:api
pnpm build
pnpm test
```

Testes e validacoes especificas ficam documentados em
[`.specs/features/certification-platform/tasks.md`](.specs/features/certification-platform/tasks.md).
