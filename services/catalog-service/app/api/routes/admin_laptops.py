"""Admin Laptop Management API routes.

Allows verified admins to edit hardware specifications and pricing for a
canonical laptop configuration, lock those curations against automated scraper
overwrites, and immediately recompute TOPSIS hardware/value scores.
"""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.admin_auth import require_admin
from app.core.database import get_db
from app.schemas.admin_laptop import AdminLaptopUpdateRequest, AdminLaptopUpdateResponse
from app.services.admin_laptop_edit_service import AdminLaptopEditService, LaptopNotFoundError

router = APIRouter(
    prefix="/admin/laptops",
    tags=["Admin Laptop Management"],
    dependencies=[Depends(require_admin)],
)


@router.patch(
    "/{canonical_id}",
    response_model=AdminLaptopUpdateResponse,
    status_code=status.HTTP_200_OK,
    summary="Edit laptop specifications or pricing and recompute TOPSIS metrics",
    description=(
        "Partially updates any hardware specification or pricing field on a canonical laptop "
        "(canonical_id itself is read-only), locks edited fields against future scraper overwrites, "
        "recomputes LaptopMetrics scores, and invalidates catalog/recommendation caches."
    ),
)
async def update_admin_laptop_specs(
    canonical_id: str,
    payload: AdminLaptopUpdateRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> AdminLaptopUpdateResponse:
    """Apply validated admin spec/price edits and return updated laptop detail plus TOPSIS deltas."""
    cache = getattr(request.app.state, "cache", None)
    service = AdminLaptopEditService(cache=cache)
    try:
        return await service.update_laptop_specs(
            session=db,
            canonical_id=canonical_id,
            request=payload,
        )
    except LaptopNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
