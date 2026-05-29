"""Pydantic response schemas for the search API."""
from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel


class SearchResult(BaseModel):
    rank: int
    score: float
    theme: str
    title: str
    fileName: str
    heading: Optional[str] = None
    snippet: str
    fetchPath: str
    fetchUrl: str
    docPath: str


class SearchResponse(BaseModel):
    query: str
    model: str
    topK: int
    theme: Optional[str] = None
    results: List[SearchResult]


class HealthResponse(BaseModel):
    status: str
    model: str
    indexLoaded: bool
    chunkCount: int
