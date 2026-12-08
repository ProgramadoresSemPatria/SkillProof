# Gerador das telas (FigCraft)

As telas de `../skillproof.figcraft` são geradas por script, via o servidor MCP do FigCraft (`figcraft-cli mcp`).

- `sp.py`: tokens (cores, fontes) e componentes (barra superior, trilha da jornada, botões).
- `screens.py`: as 10 telas. Para gerar todas: `python screens.py`. Para gerar só algumas: `python screens.py 3 4`.
- `pages.py`: páginas Design system (tokens, tipografia, componentes com variantes) e System design (arquitetura e ciclo de vida da tentativa). Roda sobre o arquivo já gerado: `python pages.py` e depois `python mcpc.py call calls_pages.json`. Rodar duas vezes duplica as páginas.
- `states.py`: página Estados, com 25 estados das telas (dashboard, pausa, teoria, preparação e espera do desafio, análise, defesa, reprovação, certificado no app, admin e verificação pública). Roda depois de `pages.py`: `python states.py` e depois `python mcpc.py call calls_states.json`. Rodar duas vezes duplica a página. As capturas ficam em `../exports/13-estados-*.png`.
- `mcpc.py`: cliente MCP mínimo. Uso: `python mcpc.py call calls_all.json`.

O FigCraft 0.20 exige `--automation-read-root` e `--automation-write-root`; o `mcpc.py` já passa os dois. O arquivo é gerado do zero: apague `skillproof.figcraft` antes de gerar tudo de novo. Os caminhos no topo de `mcpc.py` e `sp.py` são da máquina do Matheus; ajuste antes de rodar.

Fontes: Fraunces (títulos), Public Sans (interface), JetBrains Mono (só código, SHA e hashes).
