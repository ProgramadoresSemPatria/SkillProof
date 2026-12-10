"""Eval de qualidade da revisão (T48): a ordem das notas segue a ordem das soluções de exemplo?

Roda à mão antes da demo, com a API real (gasta tokens). Cada solução de `samples.py` passa por
`review_code`, o mesmo caminho do `POST /v1/review`, e o script compara a ordem das notas com a
ordem esperada. Use `--model` mais de uma vez para comparar modelos (Haiku x Sonnet).

    cd apps/ai
    ANTHROPIC_API_KEY=... uv run python -m evals.run_eval --model claude-haiku-5-5 \
        --model claude-sonnet-5-5 --runs 2

Sem `--model`, usa `REVIEW_MODEL`. Sai com código 1 se algum modelo não mantiver a ordem.
"""

import argparse
import asyncio
import os
import statistics
import sys
from dataclasses import dataclass

from anthropic import AsyncAnthropic

from app.llm.claude import ClaudeLLM, LLMUpstreamError
from app.llm.client import LLMClient
from app.review import CRITERIA_ORDER, review_code
from evals.samples import SAMPLES, Sample

MIN_SPEARMAN = 0.85
BIG_GAP = 3  # inversão entre soluções a 3 posições ou mais de distância é falha
CONCURRENCY = 3


@dataclass
class Scored:
    sample: Sample
    position: int  # 1 = melhor, pela ordem esperada
    totals: list[int]
    criteria: dict[str, list[int]]
    cost_usd_micros: int
    failures: int

    @property
    def mean(self) -> float:
        return statistics.fmean(self.totals) if self.totals else float("nan")


async def score_samples(llm: LLMClient, model: str, runs: int) -> list[Scored]:
    gate = asyncio.Semaphore(CONCURRENCY)

    async def one(position: int, sample: Sample) -> Scored:
        scored = Scored(sample, position, [], {cid: [] for cid in CRITERIA_ORDER}, 0, 0)
        for run in range(runs):
            async with gate:
                try:
                    response = await review_code(
                        llm, sample.request(seed=f"eval-{run:04d}"), model=model
                    )
                except LLMUpstreamError as error:
                    scored.failures += 1
                    print(f"  {sample.id}: falhou ({error.code})", file=sys.stderr)
                    continue
            scored.totals.append(response.score)
            for criterion in response.criteria:
                scored.criteria[criterion.id].append(criterion.score)
            scored.cost_usd_micros += response.usage.cost_usd_micros
        return scored

    return list(await asyncio.gather(*(one(i, s) for i, s in enumerate(SAMPLES, start=1))))


def _average_ranks(values: list[float]) -> list[float]:
    """Posição de cada valor, do maior para o menor; empates recebem a posição média."""
    order = sorted(range(len(values)), key=lambda i: -values[i])
    ranks = [0.0] * len(values)
    start = 0
    while start < len(order):
        end = start
        while end + 1 < len(order) and values[order[end + 1]] == values[order[start]]:
            end += 1
        for i in order[start : end + 1]:
            ranks[i] = (start + end) / 2 + 1
        start = end + 1
    return ranks


def spearman(expected: list[float], obtained: list[float]) -> float:
    a, b = _average_ranks([-x for x in expected]), _average_ranks(obtained)
    if statistics.pstdev(a) == 0 or statistics.pstdev(b) == 0:
        return float("nan")
    mean_a, mean_b = statistics.fmean(a), statistics.fmean(b)
    covariance = sum((x - mean_a) * (y - mean_b) for x, y in zip(a, b, strict=True))
    return covariance / (len(a) * statistics.pstdev(a) * statistics.pstdev(b))


def inversions(results: list[Scored]) -> list[tuple[Scored, Scored]]:
    """Pares em que a solução melhor tirou nota menor que a pior."""
    found = []
    for i, better in enumerate(results):
        for worse in results[i + 1 :]:
            if better.totals and worse.totals and better.mean < worse.mean:
                found.append((better, worse))
    return found


def obtained_order(results: list[Scored]) -> str:
    ranked = sorted((r for r in results if r.totals), key=lambda r: (-r.mean, r.position))
    parts: list[str] = []
    for index, result in enumerate(ranked):
        if index:
            parts.append(" = " if result.mean == ranked[index - 1].mean else " > ")
        parts.append(result.sample.id)
    return "".join(parts) or "(nenhuma revisão concluída)"


def report(model: str, results: list[Scored], runs: int) -> bool:
    print(f"\n=== {model} ({runs} execução(ões) por solução) ===")
    header = "id   esp  nota  " + "  ".join(f"{cid[:5]:>5}" for cid in CRITERIA_ORDER)
    print(header + "   custo(US$)  resumo")
    for r in results:
        cells = "  ".join(
            f"{statistics.fmean(r.criteria[cid]):5.1f}" if r.criteria[cid] else "    -"
            for cid in CRITERIA_ORDER
        )
        cost = r.cost_usd_micros / 1_000_000 / max(len(r.totals), 1)
        line = f"{r.sample.id}  {r.position:>3}  {r.mean:4.1f}  {cells}   {cost:9.4f}"
        print(f"{line}  {r.sample.summary}")

    print("\nOrdem esperada: " + " > ".join(r.sample.id for r in results))
    print("Ordem obtida:   " + obtained_order(results))

    done = [r for r in results if r.totals]
    rho = (
        spearman([r.position for r in done], [r.mean for r in done])
        if len(done) > 2
        else float("nan")
    )
    swapped = inversions(results)
    big = [(a, b) for a, b in swapped if b.position - a.position >= BIG_GAP]
    failed = sum(r.failures for r in results)
    total_cost = sum(r.cost_usd_micros for r in results) / 1_000_000
    print(f"\nSpearman: {rho:.2f} (mínimo {MIN_SPEARMAN})")
    print(f"Inversões: {len(swapped)}; a {BIG_GAP}+ posições de distância: {len(big)}")
    for better, worse in swapped:
        low, high = (
            f"{better.sample.id} ({better.mean:.1f})",
            f"{worse.sample.id} ({worse.mean:.1f})",
        )
        print(f"  {low} abaixo de {high}")
    print(f"Chamadas que falharam: {failed}. Custo total: US$ {total_cost:.4f}")

    ok = failed == 0 and rho >= MIN_SPEARMAN and not big
    print("Veredito: ordem mantida" if ok else "Veredito: ordem NÃO mantida")
    return ok


async def main_async(models: list[str], runs: int) -> bool:
    llm = ClaudeLLM(AsyncAnthropic())
    ok = True
    for model in models:
        print(f"Avaliando {len(SAMPLES)} soluções com {model}...", file=sys.stderr)
        results = await score_samples(llm, model, runs)
        ok = report(model, results, runs) and ok
    return ok


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawTextHelpFormatter
    )
    parser.add_argument("--model", action="append", help="modelo a avaliar (repita para comparar)")
    parser.add_argument("--runs", type=int, default=1, help="execuções por solução (padrão 1)")
    args = parser.parse_args()

    models = args.model or ([os.environ["REVIEW_MODEL"]] if os.environ.get("REVIEW_MODEL") else [])
    if not models:
        parser.error("informe --model ou defina REVIEW_MODEL")
    if args.runs < 1:
        parser.error("--runs precisa ser 1 ou mais")
    return 0 if asyncio.run(main_async(models, args.runs)) else 1


if __name__ == "__main__":
    sys.exit(main())
