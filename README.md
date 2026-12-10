# Skillproof

Plataforma de certificacao tecnica com IA. A plataforma combina teoria,
code challenge em um repositorio do GitHub e defesa tecnica para emitir um
certificado assinado e verificavel.

Projeto de hackathon feito por: Caio Seniuk, Vandilson Brito e Matheus
Costabeber.

## Estrutura do repositorio

```text
.
├── frontend/                # Next.js; interface e componentes
│   ├── design/              # Telas, estados e gerador FigCraft
│   ├── messages/            # Traducoes pt-BR e en
│   └── src/                 # Rotas, componentes e cliente da API
├── backend/                 # NestJS, Prisma e pg-boss
│   ├── contracts/           # Contrato OpenAPI da API
│   ├── prisma/              # Schema e dados
│   ├── src/                 # Modulos por dominio
│   └── test/                # Testes e2e e de contrato
├── ai/                      # FastAPI; validacao e chamadas ao modelo de IA
│   ├── app/                 # Endpoints, schemas e clientes LLM
│   ├── contracts/           # Contrato OpenAPI da IA
│   └── tests/               # Testes com FakeLLM
├── docs/
│   └── prd.md               # Resumo de produto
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
- [`backend/contracts/README.md`](backend/contracts/README.md): uso dos contratos
  OpenAPI.

## Desenvolvimento

Requisitos: Node.js 22 ou superior, pnpm, Python 3.12 ou superior e uv.
Cada servico instala suas dependencias separadamente:

```bash
pnpm --dir frontend install --frozen-lockfile
pnpm --dir backend install --frozen-lockfile
(cd ai && uv sync --frozen)
pnpm mock:api
pnpm build
pnpm test
```

O cliente da API fica em `frontend/src/lib/api/` e seus tipos sao gerados
de `backend/contracts/api.openapi.yaml`. O cliente do servico de IA sera
gerado dentro de `backend/` a partir de `ai/contracts/ai.openapi.yaml`.

Testes e validacoes especificas ficam documentados em
[`.specs/features/certification-platform/tasks.md`](.specs/features/certification-platform/tasks.md).
