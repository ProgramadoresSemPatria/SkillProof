from src.config import load_config
from src.guard import refusal, should_refuse
from src.llm import LLMClient
from src.models import Chunk
from src.schema import parse_output


def build_prompt(question: str, chunks: list[Chunk]) -> str:
    config = load_config()
    context = "\n".join(f"[{chunk.id}] {chunk.text}" for chunk in chunks)
    return (
        "Responda só com o contexto. Devolva um JSON com os campos "
        f'"{config.answer_field}" (texto) e "{config.citations_field}" (ids citados).\n'
        f"{context}\nPergunta: {question}"
    )


def answer(question: str, chunks: list[Chunk], llm: LLMClient) -> dict[str, object]:
    if should_refuse(chunks):
        return refusal()
    config = load_config()
    prompt = build_prompt(question, chunks)
    for _ in range(config.max_attempts):
        raw = llm.complete(prompt, max_tokens=config.max_output_tokens)
        try:
            return parse_output(raw, chunks)
        except ValueError:
            continue
    return refusal()
