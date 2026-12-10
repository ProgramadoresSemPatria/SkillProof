---
name: criar-issue
description: Create GitHub issues for SkillProof with an assignee, label, type, priority, effort, and a linked branch. Use when asked to create or report an issue.
---

# Criar issue

1. Confirme o repositório, o problema e o escopo. Consulte issues existentes
   para identificar duplicatas e verifique as labels, os tipos e os campos de
   projeto disponíveis. Se uma decisão de escopo for ambígua, pergunte antes.
2. Escreva em português usando sempre esta estrutura de seções no corpo (nessa
   ordem):
   - `## Contexto`: origem do achado (auditoria, revisão, relato de usuário…)
     e onde/como foi identificado.
   - `## Encontrado`: o problema em si, com caminho `arquivo:linha` e trecho
     de código relevante quando aplicável.
   - `## Impacto`: a consequência concreta se não for corrigido.
   - `## Critérios de aceite`: o que precisa ser verdade para considerar
     resolvido (comportamento esperado, teste cobrindo o caso, gate que deve
     passar). Se houver mais de um item acionável (decisão, implementação,
     testes, validação…), use `## Checklist` com um item `- [ ]` por tarefa em
     vez de lista solta — mesmo que sejam passos de uma única issue, não só
     quando reúne features separadas. Descreva dependências entre itens e
     referencie issues/PRs/commits relacionados. Exemplo:
     `- [ ] Migrar a limpeza para pg-boss, idempotente (depende de T26+); remover o @Cron atual (PR #62).`
     Só uma issue de item único (um fix, uma decisão isolada) dispensa o
     Checklist, mas mantém as demais seções.
   - `## Priority e Effort`: justifique em 1-2 frases a classificação que será
     preenchida no passo 4 (por que essa prioridade, por que esse esforço).
3. Crie a issue com pelo menos uma label apropriada e atribua-a conforme o
   escopo: frontend a `vandilsonbrito`, IA a `matheuscostabeber` e backend a
   `CaioSeniuk`. Use `gh issue create --assignee @me` só quando a conta
   autenticada (`gh auth status`) for a mesma do responsável do escopo; caso
   contrário, passe `--assignee <usuário>` explicitamente. Se envolver mais de
   uma área ou o responsável não estiver claro, peça ao usuário que decida.
   Defina o type `Bug`, `Task` ou `Feature` via `gh api graphql` com
   `updateIssue` e `issueTypeId`.
4. Associe cada issue ao projeto
   [SkillProof](https://github.com/orgs/ProgramadoresSemPatria/projects/9).
   Preencha os campos reais `Priority` e `Effort` **diretamente no campo do
   projeto** (não em comentário) conforme impacto e tamanho do trabalho. As
   opções atuais são `Urgent`, `High`, `Medium` e `Low` para Priority, e
   `High`, `Medium` e `Low` para Effort; confirme as opções no projeto antes
   de preencher. Só comente a classificação no corpo quando não houver opção
   óbvia — nunca como substituto de preencher o campo. Se não conseguir
   associar ou preencher, informe o bloqueio.
   Para preencher, use `gh project item-edit --id <item-id> --project-id
   <project-id> --field-id <field-id> --single-select-option-id <option-id>`.
   Para confirmar que gravou, consulte direto por GraphQL (`node(id:
   "<item-id>") { ... on ProjectV2Item { fieldValues(first: 20) { nodes { ...
   on ProjectV2ItemFieldSingleSelectValue { name field { ... on
   ProjectV2SingleSelectField { name } } } } } } }`), não só `gh project
   item-list` (pode ficar em cache). O painel lateral da issue no navegador
   pode demorar a refletir a mudança mesmo com o dado já gravado — isso é
   cache do GitHub, não falha da gravação; não insista em reeditar o campo só
   porque a UI ainda mostra vazio, confirme sempre pela API primeiro.
5. Para cada issue criada, crie uma branch remota própria a partir da versão
   atual de `develop` e vincule-a à issue no GitHub. Use um nome descritivo
   com prefixo `fix/`, `feat/`, `chore/` ou `docs/` e o número da issue. Não
   altere a branch ou o worktree local; se não conseguir criar ou vincular a
   branch, informe o bloqueio.
6. Confira a issue criada, inclusive responsável, label, type, campos e
   vínculo da branch.
   Informe o link e quaisquer passos não concluídos. Se faltar permissão para
   algum campo, não apresente uma estimativa no texto como se fosse o campo:
   informe o bloqueio e solicite o acesso necessário.
7. Antes de finalizar, confira no Project #9 se há issues abertas sem
   `Priority`/`Effort` preenchidos (ex.: `gh project item-list 9 --owner
   ProgramadoresSemPatria --format json`), não só a que acabou de criar.
   Preencha as que estiverem vazias, pelas mesmas regras do passo 4.
8. Depois de criada, sempre verifique issues existentes para identificar
   relações relevantes, inclusive trabalho que compartilha uma task ou
   dependência técnica, e registre-as no GitHub, não só em comentário:
   - **Issues relacionadas**, inclusive partes do mesmo achado ou trabalhos
     ligados por uma task compartilhada: use **Relationships** via
     `addRelatesTo` (`gh api graphql`, com `issueId` e `relatedIssueId`).
     Consulte `relatesTo` nas duas issues para confirmar o vínculo. Não crie
     relação sem conexão relevante; informe se não encontrar nenhuma.
   - **Issue que vira pai de outras já criadas a partir dela** (ex.: uma
     auditoria consolidada cujos itens foram desdobrados em issues próprias):
     use sub-issue (`addSubIssue`, com `issueId` da issue-pai e `subIssueId`
     da issue-filha). Não use sub-issue para issues que só se sobrepõem ou
     duplicam conteúdo sem relação pai-filho real — nesse caso, `relatesTo`
     ou fechar como duplicada é mais correto.
   - Depois de cada mutação, consulte de novo (`issue(number:N) { parent {
     number } subIssues(first:10){ nodes { number } } }`) para confirmar a
     direção certa: `addSubIssue(issueId: A, subIssueId: B)` deve deixar A
     como pai e B como filho; se sair invertido, desfaça com `removeSubIssue`
     antes de repetir.
   - Se a issue mapear para uma ou mais tasks de `tasks.md`, comente a issue
     citando o(s) `T<n>` e o arquivo correspondente, para quem for implementar
     achar o contexto rápido.
