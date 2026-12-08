from fastapi import APIRouter

from app.core.config import settings
from app.core.database import check_database_connection
from app.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return application and database connectivity status."""
    db_connected = check_database_connection()
    return HealthResponse(
        status="ok" if db_connected else "degraded",
        app_name=settings.app_name,
        environment=settings.app_env,
        database="connected" if db_connected else "disconnected",
    )
