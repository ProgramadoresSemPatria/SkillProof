---
name: criar-issue
description: Create GitHub issues for SkillProof with an assignee, label, type, priority, effort, and a linked branch. Use when asked to create or report an issue.
---

# Criar issue

1. Confirme o repositório, o problema e o escopo. Consulte issues existentes
   para identificar duplicatas e verifique as labels, os tipos e os campos
   nativos de issue disponíveis. Se uma decisão de escopo for ambígua,
   pergunte antes. Não publique detalhes exploráveis de vulnerabilidades não
   corrigidas; use um canal privado aprovado.
2. Escreva issues curtas e objetivas, sem repetir contexto ou critérios.
   Quando houver muito trabalho para uma role, crie uma issue-pai pequena para
   acompanhar o objetivo e subissues pequenas, acionáveis e verificáveis.
   Divida o escopo sem duplicação, registre dependências e vincule as subissues
   à issue-pai usando o relacionamento nativo do GitHub, conforme o passo 8.
   A issue-pai resume o objetivo; os critérios específicos ficam nas subissues.
   Use em português esta estrutura de seções no corpo (nessa ordem):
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
   Use os campos nativos da issue `Priority` e `Effort` como fonte oficial,
   não os campos separados `Project Priority` e `Project Effort` nem o texto
   do corpo. Classifique pelo impacto e tamanho do trabalho. As opções atuais
   são `Urgent`, `High`, `Medium` e `Low` para Priority, e `High`, `Medium`
   e `Low` para Effort; confirme os campos e opções na organização antes de
   preencher. Não sobrescreva os campos separados do projeto automaticamente.
   Consulte `organization { issueFields(first: 100) { nodes { ... on
   IssueFieldSingleSelect { id name options { id name } } } } }` via
   `gh api graphql`; grave com `setIssueFieldValue`, passando o ID da issue e
   `issueFields` com `fieldId` e `singleSelectOptionId`. Confirme os valores
   pela API em `issue { issueFieldValues(first: 20) { nodes { ... on
   IssueFieldSingleSelectValue { name field { ... on IssueFieldSingleSelect
   { name } } } } } }`. Não use `gh project item-list` ou campos de projeto
   separados como prova do valor nativo. Se não conseguir associar ou
   preencher, informe o bloqueio.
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
7. Antes de finalizar, confira os campos nativos `Priority`/`Effort` das
   issues abertas associadas ao Project #9, não só da issue recém-criada.
   Use o projeto para identificar os itens e consulte `issueFieldValues` de
   cada issue; preencha apenas os campos vazios conforme o passo 4, sem
   alterar valores existentes.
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
