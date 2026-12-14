"""Application use-case service for admin laptop spec & price editing with live TOPSIS recomputation."""

from __future__ import annotations

import logging
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.common.cache.provider import ICacheProvider
from app.domain.admin_laptop_edit import (
    build_metrics_engine_input,
    compute_metrics_delta,
    extract_metrics_snapshot,
    get_affected_metric_columns,
    merge_admin_overrides,
    should_recompute_value_score,
    snapshot_laptop_columns,
    validate_editable_updates,
)
from app.repositories.laptop_repository import LaptopRepository
from app.schemas.admin_laptop import (
    AdminLaptopUpdateRequest,
    AdminLaptopUpdateResponse,
    MetricsScoreSnapshot,
)
from app.services.catalog_query_service import CatalogQueryService
from app.services.metrics_engine import compute_laptop_metrics

logger = logging.getLogger("catalog.services.admin_laptop_edit")


class LaptopNotFoundError(Exception):
    """Raised when no laptop configuration matches the requested canonical_id."""


class AdminLaptopEditService:
    """Coordinates domain validation, TOPSIS metrics recomputation, persistence, and cache eviction."""

    def __init__(self, cache: ICacheProvider | None = None) -> None:
        self.cache = cache

    async def _invalidate_catalog_caches(self) -> None:
        if not self.cache:
            return
        for prefix in ("catalog:browse", "catalog:laptop", "catalog:recommendation", "catalog:price_history"):
            try:
                await self.cache.clear_prefix(prefix)
            except Exception as exc:
                logger.warning("Failed to invalidate cache prefix '%s': %s", prefix, exc)

    async def update_laptop_specs(
        self,
        session: AsyncSession,
        canonical_id: str,
        request: AdminLaptopUpdateRequest,
    ) -> AdminLaptopUpdateResponse:
        """Apply partial admin edits, lock edited fields, recompute LaptopMetrics, and evict caches."""
        repo = LaptopRepository(session)
        laptop = await repo.get_by_canonical_id(canonical_id)
        if laptop is None:
            raise LaptopNotFoundError(f"Laptop '{canonical_id}' not found.")

        raw_updates = request.extract_field_updates()
        field_updates = validate_editable_updates(raw_updates)

        metrics_before_raw = extract_metrics_snapshot(laptop.metrics)

        updated_snapshot = snapshot_laptop_columns(laptop)
        updated_snapshot.update(field_updates)

        overridden_fields = merge_admin_overrides(
            getattr(laptop, "admin_overridden_fields", None),
            field_updates.keys(),
            request.unlock_fields,
        )

        # Preserve existing community review intelligence only when the laptop actually has reviews.
        has_real_reviews = laptop.metrics is not None and (
            bool(getattr(laptop, "has_reviews", False))
            or (
                laptop.metrics.community_nlp_score is not None
                and float(laptop.metrics.community_nlp_score) != 56.0
            )
        )
        existing_reviews: dict[str, Any] | None = None
        if has_real_reviews:
            existing_reviews = {
                "community_nlp_score": float(laptop.metrics.community_nlp_score)
                if laptop.metrics.community_nlp_score is not None
                else None,
                "aspect_scores": {
                    "thermals_score": float(laptop.metrics.thermals_score),
                    "acoustics_score": float(laptop.metrics.acoustics_score),
                    "build_and_hinges_score": float(laptop.metrics.build_and_hinges_score),
                    "keyboard_and_trackpad_score": float(laptop.metrics.keyboard_and_trackpad_score),
                    "real_battery_and_reliability_score": float(
                        laptop.metrics.real_battery_and_reliability_score
                    ),
                },
            }

        offer_dicts = [
            {
                "store_key": off.store_key,
                "price_egp": float(off.price_egp) if off.price_egp is not None else 0.0,
                "in_stock": bool(off.in_stock),
                "is_valid_price": bool(off.is_valid_price),
            }
            for off in (laptop.offers or ())
        ]

        prefer_admin_price = "min_price_egp" in field_updates or "min_price_egp" in overridden_fields
        inferred_material_score: float | None = None
        if laptop.metrics is not None and laptop.metrics.build_quality_score is not None:
            if has_real_reviews and laptop.metrics.build_and_hinges_score is not None:
                inferred_material_score = (
                    2.0 * float(laptop.metrics.build_quality_score)
                    - float(laptop.metrics.build_and_hinges_score)
                )
            else:
                inferred_material_score = float(laptop.metrics.build_quality_score)

        engine_input = build_metrics_engine_input(
            updated_snapshot,
            offers=offer_dicts or None,
            community_reviews=existing_reviews,
            prefer_snapshot_price=prefer_admin_price,
            inferred_material_score=inferred_material_score,
        )
        recomputed_metrics = compute_laptop_metrics(engine_input, community_reviews=existing_reviews)
        affected_columns = get_affected_metric_columns(field_updates.keys())
        recompute_value = should_recompute_value_score(field_updates.keys(), affected_columns)

        await repo.apply_admin_update(
            laptop=laptop,
            field_updates=field_updates,
            overridden_fields=overridden_fields,
            metrics_data=recomputed_metrics,
            affected_metric_columns=affected_columns,
            recompute_value_score=recompute_value,
        )
        await session.commit()
        await self._invalidate_catalog_caches()

        refreshed = await repo.get_by_canonical_id(canonical_id) or laptop
        metrics_after_raw = extract_metrics_snapshot(refreshed.metrics)
        deltas = compute_metrics_delta(metrics_before_raw, metrics_after_raw)
        detail = CatalogQueryService(session=session)._orm_to_full_detail(refreshed)

        logger.info(
            "Admin updated laptop [%s]: fields=%s locked=%d",
            canonical_id,
            sorted(field_updates.keys()),
            len(overridden_fields),
        )

        return AdminLaptopUpdateResponse(
            canonical_id=refreshed.canonical_id,
            updated_fields=sorted(field_updates.keys()),
            admin_overridden_fields=overridden_fields,
            metrics_before=MetricsScoreSnapshot(**metrics_before_raw),
            metrics_after=MetricsScoreSnapshot(**metrics_after_raw),
            metrics_delta=deltas,
            laptop=detail,
        )
