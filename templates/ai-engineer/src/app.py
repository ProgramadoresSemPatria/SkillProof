"""Serviço HTTP testado pelo grader (arquivo protegido). Não mude: implemente as etapas."""

from dataclasses import asdict

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from src.answer import answer
from src.index import VectorIndex
from src.llm import get_llm
from src.models import Document
from src.retriever import retrieve

app = FastAPI(title="Assistente de política de reembolso")
state: dict[str, VectorIndex] = {}


class DocumentIn(BaseModel):
    id: str
    text: str


class IndexIn(BaseModel):
    documents: list[DocumentIn] = Field(min_length=1)


class RetrieveIn(BaseModel):
    query: str


class AnswerIn(BaseModel):
    question: str


@app.exception_handler(NotImplementedError)
async def not_implemented(_: Request, __: NotImplementedError) -> JSONResponse:
    return JSONResponse({"error": "NOT_IMPLEMENTED"}, status_code=501)


def current_index() -> VectorIndex:
    if "index" not in state:
        state["index"] = VectorIndex()
    return state["index"]


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/index")
def post_index(body: IndexIn) -> dict[str, int]:
    index = VectorIndex()
    index.add([Document(id=d.id, text=d.text) for d in body.documents])
    state["index"] = index
    return {"indexed": len(body.documents)}


@app.post("/retrieve")
def post_retrieve(body: RetrieveIn) -> dict[str, list[dict[str, object]]]:
    return {"chunks": [asdict(chunk) for chunk in retrieve(body.query, current_index())]}


@app.post("/answer")
def post_answer(body: AnswerIn) -> dict[str, object]:
    chunks = retrieve(body.question, current_index())
    return answer(body.question, chunks, get_llm())
