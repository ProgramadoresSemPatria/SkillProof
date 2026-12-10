"""Tipos comuns do contrato `ai.openapi.yaml`. JSON em camelCase (aliases do Pydantic)."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

Track = Literal["AI_ENGINEER", "FULL_STACK", "DATA_ENGINEER"]
Locale = Literal["pt", "en"]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class SourceFile(CamelModel):
    path: str
    content: str


class LineRange(CamelModel):
    path: str
    start_line: int = Field(ge=1)
    end_line: int = Field(ge=1)


class Usage(CamelModel):
    input_tokens: int = Field(ge=0)
    output_tokens: int = Field(ge=0)
    cache_read_tokens: int = Field(ge=0)
    cache_write_tokens: int = Field(ge=0)
    cost_usd_micros: int = Field(ge=0)
    model: str
