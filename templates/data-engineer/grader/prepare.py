"""Escreve os lotes da execução e o plano que o workflow segue para rodar o ETL do candidato.

    python prepare.py <pasta de trabalho>

Para cada cenário, `<pasta>/<cenário>/<lote>/` recebe os CSVs. O `plan.txt` tem uma linha por
execução do ETL, na ordem: `<cenário> <número da execução> <lote>`. O workflow roda cada uma com o
lote montado em /input e `<pasta>/<cenário>/db` em /output, e grava o código de saída em
`<pasta>/<cenário>/run-<número>.exit`, fora do que o ETL enxerga.
"""

import os
import sys
from pathlib import Path

from datagen import generate
from harness import load_config


def prepare(work: Path, seed: str, run_id: str) -> None:
    dataset = generate(seed, run_id, load_config().format)
    plan = []
    for scenario in dataset.scenarios.values():
        for batch, files in scenario.batches.items():
            folder = work / scenario.name / batch
            folder.mkdir(parents=True, exist_ok=True)
            for csv_file in files:
                with open(folder / csv_file.name, "w", encoding="utf-8", newline="") as out:
                    out.write(csv_file.content())
        (work / scenario.name / "db").mkdir(exist_ok=True)
        plan += [f"{scenario.name} {number} {batch}" for number, batch in enumerate(scenario.runs, start=1)]
    (work / "plan.txt").write_text("\n".join(plan) + "\n", encoding="utf-8")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("uso: python prepare.py <pasta de trabalho>")
    prepare(Path(sys.argv[1]), load_config().seed, os.environ.get("GITHUB_RUN_ID", "local"))
