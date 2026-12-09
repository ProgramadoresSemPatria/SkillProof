from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Skillproof AI service (api ↔ ai)", version="0.1.0")


class Health(BaseModel):
    status: Literal["ok"]


@app.get("/healthz", tags=["health"], operation_id="getHealthz")
def get_healthz() -> Health:
    return Health(status="ok")
