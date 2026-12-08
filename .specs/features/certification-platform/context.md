# Certification Platform Context

**Gathered:** 2026-12-07 (grilling round 1)
**Spec:** `.specs/features/certification-platform/spec.md` (not written yet)
**Status:** Gathering decisions - grilling in progress

---

## Feature Boundary

Plataforma que certifica um profissional em UMA de três roles (Full Stack Engineer, AI Engineer, Data Engineer), escolhida pelo candidato, por meio de três etapas sequenciais - avaliação teórica, code challenge e defesa técnica com IA - e emite um certificado verificável publicamente. IA é obrigatória dentro do produto e no desenvolvimento. Equipe: 3 devs (stack comum Node.js), 1 semana de hackathon.

---

## Implementation Decisions

### Identidade e acesso (R1-Q1)

- Login padrão com JWT + GitHub OAuth. - user: "Vamos implementar um login padrão com JWT e Github OAuth."
- Pendente (rodada 2): login por e-mail/senha além do GitHub? Validação contra a base Borderless.

### Trilhas (R1-Q2)

- Três trilhas funcionais; **AI Engineer é a trilha vitrine** da demo. - user: "Queremos colocar como vitrine a trilha de AI Engineer, ja que o projeto é mais focado em IA. Porém manter as outras trilhas mencionadas."
- Linguagem por desafio (recomendação aceita implicitamente, a confirmar com os temas): Full Stack = TypeScript; AI Engineer = Python; Data Engineer = Python + SQL. Testes ocultos caixa-preta.

### Fluxo, tentativas e carência (R1-Q3)

- Etapas sequenciais Teoria -> Desafio -> Defesa com corte por etapa.
- Carência de **3 dias** após reprovação. - user: "Queremos diminuir o período de carência, para 3 dias."
- "Duas tentativas ativas para o usuario antes da reprovação" - semântica pendente (rodada 2).

### Pontuação (R1-Q4) - aceito

- Final = Teoria 20% + Desafio 40% + Defesa 40%.
- Desafio = 60% testes ocultos (determinístico) + 40% code review por IA com rubrica.
- Defesa = rubrica 25/25/20/15/15 (compreensão do código / justificativa / domínio de conceitos / identificar problemas / propor melhorias).
- Aprovado se final >= 70 e nenhuma etapa < 60. Sem níveis.

### Etapa teórica (R1-Q5)

- Banco curado por role (IA ajuda a redigir, humano revisa), múltipla escolha com cenários, uma por tela, sem voltar, alternativas embaralhadas.
- **15 questões sorteadas, 3 minutos cada.** - user: "Quero aumentar o tempo de cada questão para 3min, com 15 questões."

### Code challenge - repositório (R1-Q6)

- O candidato cria o repositório **na própria conta**, a partir do template da role, via Octokit. - user: "O próprio usuário é redirecionado para criar um repositório na própria conta, utilizando o template pré definido com base na Role (...) e tudo isso vai ser feito através do octokit."
- A plataforma recebe as alterações via evento (webhook) do GitHub. - user: "A nossa plataforma não precisará baixar o código novamente, pois iremos rebeber no evento do octokit somente a alteração do usuário."
- Pendente (rodada 2): onde rodam os testes ocultos e como a plataforma obtém o conteúdo (payload de push não traz o conteúdo dos arquivos).

### Code challenge - tempo (R1-Q7)

- **1 hora**, contada a partir do início do desafio. - user: "quero diminuir para 1h o desafio técnico."
- Variante por seed (recomendação, não contestada).

### Defesa com IA (R1-Q8) - aceito

- Texto, 6 perguntas adaptativas citando trechos reais do código, 4 min por resposta, colar bloqueado (P1).
- Modificação ao vivo: IA pede mudança pequena, candidato faz push em 15 min, teste oculto valida (P2).
- Voz (P3).

### Integridade (R1-Q9) - aceito

- IA permitida durante o desafio; a defesa prova domínio.
- Sinais (tempo, sorteio, seed, paste bloqueado, troca de aba/foco, histórico de commits, consistência código x defesa) geram flags para revisão humana; nunca reprovação automática. Sem webcam.

### Certificado e verificação (R1-Q10)

- Página pública `/verify/<code>`, QR code no PDF, payload assinado Ed25519 com chave pública publicada, status válido/revogado/expirado, validade 2 anos. LinkedIn P2, Open Badges 3.0 P3.
- **Adicional:** histórico público com evidências, notas, perguntas de auditoria das decisões do code challenge, e o repositório do challenge público. - user: "queremos colocar um histórico com evidências, notas, demonstrando as perguntas da auditoria das decisões que ele tomou no code challenge, e o repositório do code challenge público."

### Stack (R1-Q11)

- NestJS (API/orquestração) + Next.js (front) + PostgreSQL/Prisma; jobs assíncronos via fila no Postgres.
- **Serviço de IA em Python**, comunicação NestJS <-> Python via API HTTP. - user: "A parte de IA será com Python, e a comunicação do NestJS com Python vai ser via API."
- **Monorepo único** por enquanto. - user: "Tudo no mesmo repositório (por enquanto)."
- **Deploy em aberto.** - user: "A parte de deplou ficara em aberto por enquanto, não decidimos ainda."

### LLM (R1-Q12)

- Claude (Anthropic API) atrás de um adapter. Modelos por tarefa definidos no Design.

### Idioma (R1-Q13)

- Interface e certificado em **Português e Inglês, conforme o idioma do navegador**. - user: "Português e Inglês. Baseado no navegador do usuário."

---

### Rodada 2 (2026-12-07)

- **R2-Q1 Login: opção (a).** Cadastro com e-mail e senha, emitindo JWT próprio. O GitHub é conectado depois via OAuth, obrigatório antes do desafio. - user: "Opção A." Pendente: validação contra a base Borderless e detalhes de verificação de e-mail e senha.
- **R2-Q2 Tentativas: opção (a), por etapa.** Uma refação por etapa. A segunda falha reprova a tentativa e inicia a carência de 3 dias. Refazer o desafio gera um novo repositório com nova seed. - user: "Opção A."
- **R2-Q3 Correção: opção (a), workflow no repositório do candidato.** - user: "Opção A. Nessa parte de forjar, vamos validar no nosso sistema de ele alterar somente os arquivos que permitirmos, se for alterado qualquer arquivo fora do escopo será invalidado a atividade."
- **R2-Q4 Repositório público sempre**, desde a criação. - user: "Público sempre."
- **R2-Q5 Evidências públicas: aceito.** SHA avaliado, notas por etapa e por critério, resultado dos testes (sem o código dos testes), perguntas e respostas da defesa com a justificativa da IA, e linha do tempo com horários do servidor. A teoria aparece só com a nota. Alertas de integridade só para o admin.
- **R2-Q6 Temas dos desafios: aceitos com ressalva.** - user: "Sim, mas com ressalvas, sera modificado depois quando tivermos o template pronto." AI Engineer: RAG com citações, recusa e saída por schema, com `LLMClient` falso nos testes. Full Stack: API de reservas + tela. Data Engineer: ETL de CSVs para DuckDB com relatório de qualidade.
- **R2-Q7 Início da defesa: aceito.** "Finalizar desafio" encerra antes do prazo. A defesa usa o último SHA dentro do prazo e pode ser iniciada em até 24h, depois que a análise fica pronta. Pushes fora do prazo são ignorados.
- **R2-Q8 Painel admin: aceito.** Lista e filtros de tentativas, detalhe com alertas, revogar certificado com motivo, zerar carência. Banco de questões e desafios versionados no repositório.
- **R2-Q9 Identidade: aceito.** Nome Skillproof, tema escuro primeiro (com claro), estética técnica e editorial, uma cor de destaque, certificado e página de verificação sóbrios.
- **R2-Q10 Divisão: aceito.** A = Next.js, B = NestJS, C = serviço de IA em Python + conteúdo AI Engineer. OpenAPI no dia 1.
- **R2-Q11 Demo: aceito.** Trilha AI Engineer ao vivo, modo demo com tempos curtos, push de solução pronta, defesa curta, emissão, QR no celular, tela "IA no desenvolvimento".

### Rodada 3 (2026-12-07)

- **R3-Q1 Pipelines.** - user: "Os pipelines irão rodar um repositorio do proprio usuario que vai vir do nosso template." Os três reforços (resultado buscado via API com hash do workflow, testes caixa-preta isolados, parametrizados por seed) são compatíveis com essa decisão; confirmação pendente na rodada 4.
- **R3-Q2 Code challenge dividido em etapas.** - user: "Code challenge vai ser dividido em etapas, se ele enviar o arquivo sujo em uma das etapas vai reiniciar a etapa, não ira passar para a proxima." Arquivo fora do escopo bloqueia o avanço e reinicia a etapa. Detalhes (quantidade de etapas, regra de avanço, tempo) pendentes na rodada 4.
- **R3-Q3 Sem base Borderless; resto aceito.** - user: "Retirar essa base borderless. E considerar as outras." Cadastro aberto com nome, e-mail e senha (mínimo de 8 caracteres, argon2), JWT de acesso de 15min + refresh, bloqueio temporário após 5 senhas erradas. Verificação de e-mail e recuperação de senha em P2.
- **R3-Q4 Timers no servidor: aceito.** Reload ou queda não pausa; retomada com o tempo restante; item expirado vale 0.
- **R3-Q5 Uma role por usuário.** - user: "A regra é que o usuário só pode certificar um dos três roles (AI Engineer, Fullstack ou Data Engineer)." Detalhe de quando a role trava, pendente na rodada 4.
- **Premissas da rodada 3 sem objeção:** retry 3x com espera crescente e depois pausa + alerta ao admin; limite de tokens por tentativa; admin via seed; PDF no idioma do navegador; LGPD fora de escopo; modo demo por flag de ambiente.

### Rodada 4 (2026-12-07)

- **R4-Q1 Dados via Octokit.** - user: "Todos os dados serão enviados através do octokit." A plataforma obtém resultados, runs, artefatos e diffs pela API do GitHub (Octokit), sem POST de nota vindo do workflow. Isolamento dos testes em containers e valores por seed: premissa do agente, sem objeção do usuário.
- **R4-Q2 Estrutura em etapas: aceito.** 3 etapas dentro de 1h total, lista de arquivos permitidos e testes por etapa, instruções na plataforma e em `STEPS.md`, nota do desafio = média ponderada das etapas (60% testes + 40% code review da IA).
- **R4-Q3 Avanço exige 100% dos testes da etapa.** - user: "Sim, exigir 100% dos testes." Envio com arquivo fora do escopo é recusado, a etapa volta para em andamento, o relógio continua e não gasta tentativa; a plataforma não mexe no repositório.
- **R4-Q4 Role trava na emissão (opção b).** - user: "B." O usuário troca de role entre tentativas enquanto não tem certificado; ao ser certificado, não pode certificar outra role.

### Rodada 5 (2026-12-07)

- **R5-Q1 Prazo estourado com etapas incompletas: aceito.** A parte de testes conta 20 pontos por etapa concluída. O code review avalia o último SHA dentro do prazo. Desafio abaixo de 60 reprova a etapa (conta como tentativa, nova seed na refação). Com 60 ou mais, segue para a defesa. - user: "Sim"
- **R5-Q2 Carência por usuário: aceito.** - user: "Sim, e cada usuário tem 2 tentativas ativas." Interpretado como as 2 tentativas por etapa de R2-Q2, com uma certificação ativa por vez. Confirmado em 2026-12-08 (ver abaixo).

### Pontos adiados (2026-12-07 → 2026-12-08)

- **Adiamento.** - user: "Sobre esses pontos que você mencionou, eu quero decidir mais tarde."
- **Decisão sobre os pontos 1 a 3.** - user: "De 1 até 3 pode aceitar, a 4 ainda tenho que validar com meu time, de qualquer forma, deixe esse ponto pendente para ser analisado depois."
  - **1. "2 tentativas ativas" = 2 tentativas por etapa.** Uma certificação em andamento por vez. Reprovar com todas as etapas ≥60 e final <70 encerra direto (RES-03).
  - **2. Rubrica do code review = base comum + critério da role, 25% cada.** Corretude e casos de borda; design e organização; legibilidade e tratamento de erros; critério da role (AI Engineer: avaliação e custo do uso de LLM; Data Engineer: qualidade dos dados e reprocessamento sem duplicar; Full Stack: contrato da API e validação de entrada). REV-07.
  - **3. Defesa não iniciada em 24h = reprovação da etapa.** A 2ª tentativa ganha nova janela de 24h (DEF-14). Prazos congelados em `PAUSED` (ATT-10).
  - **4. Testes visíveis/isolados: pendente.** O usuário vai validar com o time. Opções apresentadas: A visíveis + seed + containers separados (default atual); B visíveis + suíte oculta no fim, rodada pela plataforma (muda AD-003); C tudo oculto; D visíveis sem isolamento.

## Specific References

- PDF "Hackaton Borderless" (sugestões, não fonte de verdade): GitHub Skills como inspiração de fluxo; AI Technical Defense; rubrica da defesa; Context Analyzer / Technical Interviewer / Evaluation Engine.

## Deferred Ideas

- Defesa por voz (P3); Open Badges 3.0 (P3).
