# Gerador das telas (FigCraft)

As telas de `../skillproof.figcraft` são geradas por script, via o servidor MCP do FigCraft (`figcraft-cli mcp`).

## Telas atuais (redesenho de 08/12)

Tema escuro com destaque violeta. Fontes: Space Grotesk (títulos), Poppins (interface), JetBrains Mono (código, SHA e hashes).

- `skp_ui.py`: tokens (cores, fontes, ícones) e componentes (barra lateral, botões, pills, cards).
- `skp_screens.py`: as 10 telas (`TELAS`) e os 25 estados (`ESTADOS`), na ordem dos arquivos em `../exports/`.
- `mcpsession.py`: cliente MCP em sessão, com `call`, `cmd` e `equalize`. Usa `frontend/design/` como pasta de trabalho.
- `redesign.py`: apaga as telas e os estados de `skillproof.figcraft`, recria a partir de `skp_screens.py` e salva. Mantém as páginas Design system e System design. Uso: `python redesign.py`.
- `export.py`: exporta as telas e os estados para `../exports/` com os nomes atuais. Não altera o arquivo. Uso: `python export.py`.

Para mudar uma tela: edite `skp_screens.py`, rode `python redesign.py` e depois `python export.py`.

## Scripts da primeira versão

`sp.py`, `screens.py`, `pages.py`, `states.py` e `mcpc.py` geraram a primeira versão (tema azul-marinho e dourado). `pages.py` ainda é a fonte das páginas Design system e System design, que não foram redesenhadas: `../exports/11-*` e `../exports/12-*` continuam com o tema antigo.

O caminho do `figcraft-cli.exe` no topo de `mcpsession.py` e `mcpc.py` é o da instalação padrão no Windows; ajuste se for diferente.
