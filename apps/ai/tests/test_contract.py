"""Teste de contrato (T12, AD-006): o OpenAPI do FastAPI contra docs/contracts/ai.openapi.yaml."""

from typing import Any

from fastapi import FastAPI
from pydantic import BaseModel

from app.main import app
from tests.contract import contract_divergences, load_contract


def _openapi_of(fake_app: FastAPI) -> dict[str, Any]:
    return fake_app.openapi()


def test_endpoints_implementados_batem_com_o_contrato() -> None:
    assert contract_divergences(app.openapi(), load_contract()) == []


def test_falha_com_endpoint_fora_do_contrato() -> None:
    fake = FastAPI()

    @fake.get("/v1/extra", operation_id="getExtra")
    def extra() -> dict[str, str]:
        return {}

    divergences = contract_divergences(_openapi_of(fake), load_contract())

    assert divergences == ["GET /v1/extra: não existe no contrato"]


def test_falha_com_schema_de_resposta_divergente() -> None:
    class WrongHealth(BaseModel):
        state: str

    fake = FastAPI()

    @fake.get("/healthz", operation_id="getHealthz")
    def healthz() -> WrongHealth:
        return WrongHealth(state="ok")

    divergences = contract_divergences(_openapi_of(fake), load_contract())

    assert len(divergences) == 1
    assert divergences[0].startswith("GET /healthz: resposta 200 diverge do contrato")


def test_falha_com_operation_id_divergente() -> None:
    fake = FastAPI()

    @fake.get("/healthz", operation_id="healthCheck")
    def healthz() -> dict[str, str]:
        return {"status": "ok"}

    divergences = contract_divergences(_openapi_of(fake), load_contract())

    assert "GET /healthz: operationId 'healthCheck' difere do contrato 'getHealthz'" in divergences


def test_falha_com_status_de_resposta_fora_do_contrato() -> None:
    class Health(BaseModel):
        status: str

    fake = FastAPI()

    @fake.get("/healthz", operation_id="getHealthz", responses={503: {"description": "Fora"}})
    def healthz() -> Health:
        return Health(status="ok")

    divergences = contract_divergences(_openapi_of(fake), load_contract())

    assert "GET /healthz: resposta 503 não existe no contrato" in divergences


def test_falha_com_corpo_do_pedido_divergente() -> None:
    class PartialReview(BaseModel):
        track: str

    fake = FastAPI()

    @fake.post("/v1/review", operation_id="reviewCode")
    def review(body: PartialReview) -> dict[str, str]:
        return {}

    divergences = contract_divergences(_openapi_of(fake), load_contract())

    assert any(
        d.startswith("POST /v1/review: corpo do pedido diverge do contrato") for d in divergences
    )
