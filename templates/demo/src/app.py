"""Serviço HTTP testado pelo grader (arquivo protegido). Não mude: implemente as etapas."""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from src.add import add
from src.config import load_config
from src.slug import slugify
from src.stats import stats

app = FastAPI(title="API de utilidades")

Number = int | float


class AddIn(BaseModel):
    a: Number
    b: Number


class SlugIn(BaseModel):
    text: str


class StatsIn(BaseModel):
    numbers: list[Number]


@app.exception_handler(NotImplementedError)
async def not_implemented(_: Request, __: NotImplementedError) -> JSONResponse:
    return JSONResponse({"error": "NOT_IMPLEMENTED"}, status_code=501)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/add")
def post_add(body: AddIn) -> dict[str, Number]:
    return {"result": add(body.a, body.b)}


@app.post("/slugify")
def post_slugify(body: SlugIn) -> dict[str, str]:
    return {"slug": slugify(body.text, load_config().separator)}


@app.post("/stats", response_model=None)
def post_stats(body: StatsIn) -> dict[str, Number] | JSONResponse:
    try:
        return stats(body.numbers, load_config().decimals)
    except ValueError:
        return JSONResponse({"error": "EMPTY_LIST"}, status_code=400)
