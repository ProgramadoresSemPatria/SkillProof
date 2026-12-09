from fastapi.testclient import TestClient

from app.main import app


def test_healthz_responde_200_com_status_ok() -> None:
    # Contrato: GET /healthz -> 200 {"status": "ok"} (docs/contracts/ai.openapi.yaml)
    response = TestClient(app).get("/healthz")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
