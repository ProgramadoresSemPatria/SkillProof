from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel

from app.defense_evaluate import router as defense_evaluate_router
from app.defense_question import router as defense_question_router
from app.errors import install_error_handlers
from app.review import router as review_router

app = FastAPI(title="Skillproof AI service (api ↔ ai)", version="0.1.0")
install_error_handlers(app)
app.include_router(review_router)
app.include_router(defense_question_router)
app.include_router(defense_evaluate_router)


class Health(BaseModel):
    status: Literal["ok"]


@app.get("/healthz", tags=["health"], operation_id="getHealthz")
def get_healthz() -> Health:
    return Health(status="ok")
