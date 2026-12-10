---
name: criar-issue
description: Create GitHub issues for SkillProof with an assignee, label, type, priority, and effort. Use when asked to create or report an issue.
---

# Criar issue

1. Confirme o repositório, o problema e o escopo. Consulte issues existentes
   para identificar duplicatas e verifique as labels, os tipos e os campos de
   projeto disponíveis. Se uma decisão de escopo for ambígua, pergunte antes.
2. Escreva em português um título claro e uma descrição com contexto, impacto
   e evidências. Se houver mais de um item acionável (decisão, implementação,
   testes, validação…), use sempre `## Checklist` com um item `- [ ]` por
   tarefa em vez de uma lista solta de critérios de aceite — mesmo que as
   tarefas sejam passos de uma única issue, não só quando reúne features
   separadas. Descreva dependências entre itens e referencie issues/PRs/commits
   relacionados. Exemplo:
   `- [ ] Migrar a limpeza para pg-boss, idempotente (depende de T26+); remover o @Cron atual (PR #62).`
   Só uma issue de item único (um fix, uma decisão isolada) dispensa o
   Checklist.
3. Crie a issue com pelo menos uma label apropriada e atribua-a ao Caio. Use
   `gh issue create --assignee @me` apenas se a conta autenticada for a dele.
   Defina o type `Bug`, `Task` ou `Feature` via `gh api graphql` com
   `updateIssue` e `issueTypeId`.
4. Preencha os campos reais `Priority` e `Effort` do GitHub Projects conforme
   impacto e tamanho do trabalho, usando as opções disponíveis. Explique a
   classificação no corpo quando não houver opção óbvia.
5. Confira a issue criada, inclusive responsável, label, type e campos.
   Informe o link e quaisquer passos não concluídos. Se faltar permissão para
   algum campo, não apresente uma estimativa no texto como se fosse o campo:
   informe o bloqueio e solicite o acesso necessário.
