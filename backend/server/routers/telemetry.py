from fastapi import APIRouter, Depends

from backend.common.models.schemas import (
    BrowserTelemetryRequest,
    BrowserTelemetryResponse,
    BrowserTelemetryStatusResponse,
)
from backend.common.services.auth.resolver import get_current_principal
from backend.common.services.auth.types import AuthPrincipal
from backend.common.services.telemetry.browser_metadata import (
    get_browser_signal_snapshot,
    record_browser_event,
)

router = APIRouter(tags=["Telemetry"])


@router.post("/browser", response_model=BrowserTelemetryResponse)
def ingest_browser_metadata(
    request: BrowserTelemetryRequest,
    principal: AuthPrincipal = Depends(get_current_principal),
):
    snapshot = record_browser_event(principal.user_id, request)
    return BrowserTelemetryResponse(
        status="captured",
        event_count=snapshot.event_count,
        last_seen=snapshot.last_seen,
    )


@router.get("/browser/status", response_model=BrowserTelemetryStatusResponse)
def get_browser_metadata_status(
    principal: AuthPrincipal = Depends(get_current_principal),
):
    return get_browser_signal_snapshot(principal.user_id)
