from __future__ import annotations

import asyncio
import json
from urllib.parse import urlparse

from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from app.config import settings
from app.scanner import run_live_audit
from app.schemas import (
    CreateScanPayload,
    CreateScanResponse,
    DashboardSummary,
    ScanDetailResponse,
    ScanRecord,
)
from app.store import store

app = FastAPI(title=settings.app_name, version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root_health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "vibelytics-api",
        "docs": "/docs",
    }


@app.get(f"{settings.api_prefix}/health")
async def health_check() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "vibelytics-api",
        "mode": "live-http-audit",
    }


@app.get(f"{settings.api_prefix}/dashboard", response_model=DashboardSummary)
async def get_dashboard() -> DashboardSummary:
    return store.get_dashboard_summary()


@app.get(f"{settings.api_prefix}/scans", response_model=list[ScanRecord])
async def list_scans() -> list[ScanRecord]:
    return store.list_scans()


@app.post(f"{settings.api_prefix}/scans", response_model=CreateScanResponse)
async def create_scan(
    payload: CreateScanPayload,
    background_tasks: BackgroundTasks,
) -> CreateScanResponse:
    repo_str = str(payload.repoUrl)
    parsed_repo = urlparse(repo_str)
    if parsed_repo.netloc not in ("github.com", "www.github.com"):
        raise HTTPException(
            status_code=422,
            detail="repoUrl must point to github.com.",
        )

    segments = [seg for seg in parsed_repo.path.split("/") if seg]
    if len(segments) < 2:
        raise HTTPException(
            status_code=422,
            detail="repoUrl must include both owner and repository name.",
        )

    record = store.create_scan(
        repo_url=repo_str,
        website_url=str(payload.websiteUrl),
        branch=payload.branch,
    )
    background_tasks.add_task(run_live_audit, store, record.id)

    return CreateScanResponse(
        scanId=record.id,
        status=record.status,
        source="api",
        message="Live HTTP & repository metadata audit queued.",
    )


@app.get(f"{settings.api_prefix}/scans/{{scan_id}}", response_model=ScanDetailResponse)
async def get_scan_detail(scan_id: str) -> ScanDetailResponse:
    scan = store.get_scan(scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    return ScanDetailResponse(
        scan=scan,
        findings=store.get_findings(scan_id),
    )


@app.get(f"{settings.api_prefix}/scans/{{scan_id}}/stream")
async def stream_scan_progress(scan_id: str) -> StreamingResponse:
    scan = store.get_scan(scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    async def event_generator():
        queue = store.subscribe(scan_id)
        try:
            # Send initial snapshot immediately
            current = store.get_scan(scan_id)
            if current:
                yield f"data: {json.dumps({'type': 'snapshot', 'scan': current.model_dump()})}\n\n"
                if current.status in ("completed", "failed"):
                    return

            while True:
                try:
                    event = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield f"data: {json.dumps(event)}\n\n"
                    if event.get("type") in ("scan_completed", "scan_failed"):
                        break
                except asyncio.TimeoutError:
                    yield ": keep-alive\n\n"
        finally:
            store.unsubscribe(scan_id, queue)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    )
