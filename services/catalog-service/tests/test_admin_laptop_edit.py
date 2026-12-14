"""Unit and API tests for Admin Laptop Spec & Price Editor and override locks."""

from __future__ import annotations

from datetime import UTC, datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock
import uuid

import pytest
from httpx import ASGITransport, AsyncClient
from pydantic import ValidationError

from app.api.dependencies.admin_auth import require_admin
from app.core.database import get_db
from app.domain.admin_laptop_edit import (
    build_metrics_engine_input,
    compute_metrics_delta,
    extract_metrics_snapshot,
    filter_locked_fields_for_ingestion,
    merge_admin_overrides,
    restore_locked_columns,
    snapshot_laptop_columns,
    validate_editable_updates,
)
from app.main import app
from app.models.laptop import LaptopConfiguration
from app.models.metrics import LaptopMetrics
from app.repositories.seeder import CatalogSeederRepository
from app.schemas.admin_laptop import AdminLaptopUpdateRequest
from app.services.admin_laptop_edit_service import AdminLaptopEditService, LaptopNotFoundError
from app.services.metrics_engine import compute_laptop_metrics


def _make_sample_laptop(canonical_id: str = "laptop_test_victus_15_8gb_512gb") -> LaptopConfiguration:
    now = datetime(2026, 12, 14, 12, 0, tzinfo=UTC)
    laptop_id = uuid.uuid4()
    laptop = LaptopConfiguration(
        id=laptop_id,
        canonical_id=canonical_id,
        mpn="C7VS0EA",
        brand="HP",
        laptop_family="Victus",
        laptop_model="Victus 15-fa2035nia",
        title="HP Victus 15-fa2035nia Core i5-13420H",
        thumbnail_url="https://example.com/victus.jpg",
        base_color="Silver",
        color="Mica Silver",
        form_factor="Clamshell",
        market_positioning="Gaming",
        release_year=2025,
        warranty="1 Year",
        warranty_years=1,
        is_bundle=False,
        cpu_manufacturer="Intel",
        cpu_line="Core i5",
        cpu_model="Core i5-13420H",
        cpu_series="13th Gen",
        cpu_full_name="Intel Core i5-13420H",
        cpu_cores=8,
        cpu_threads=12,
        cpu_base_clock_ghz=2.1,
        cpu_boost_clock_ghz=4.6,
        cpu_cache_mb=12,
        cpu_base_power_w=45,
        cpu_npu_tops=None,
        cpu_microarchitecture="Raptor Lake-H",
        gpu_manufacturer="NVIDIA",
        gpu_model="GeForce RTX 3050",
        gpu_variant="Laptop GPU",
        gpu_vram_gb=6,
        gpu_vram_type="GDDR6",
        gpu_tdp_w=75,
        gpu_integrated=False,
        gpu_ai_tops=None,
        gpu_igpu_model=None,
        ram_capacity_gb=8,
        ram_type="DDR4",
        ram_speed_mhz=3200,
        ram_slot_count=1,
        ram_max_supported_gb=16,
        ram_is_soldered=False,
        ram_channels="Single",
        storage_capacity_gb=512,
        storage_type="SSD",
        storage_interface="PCIe 4.0 NVMe",
        storage_slot_count=1,
        display_size_inches=15.6,
        display_resolution="1920x1080",
        display_width=1920,
        display_height=1080,
        display_panel_type="IPS",
        display_refresh_rate_hz=144,
        display_aspect_ratio="16:9",
        display_brightness_nits=300,
        display_color_gamut="62.5% sRGB",
        display_touchscreen=False,
        display_hdr=False,
        battery_capacity_wh=52.5,
        battery_cells=3,
        power_adapter_w=120.0,
        fast_charging=True,
        usb_c_pd_charging=False,
        weight_kg=2.29,
        width_mm=357.9,
        depth_mm=255.0,
        height_mm=23.5,
        has_backlit_keyboard=True,
        keyboard_backlight_type="Backlit",
        has_fingerprint=False,
        has_copilot_key=False,
        security_features=["Firmware TPM"],
        speaker_count=2,
        audio_system="DTS:X Ultra",
        webcam_resolution="720p",
        has_ir_camera=False,
        has_privacy_shutter=False,
        wifi="Wi-Fi 6",
        bluetooth="Bluetooth 5.4",
        has_ethernet=True,
        ethernet_speed="1 Gbps",
        has_card_reader=False,
        operating_system="FreeDOS",
        ports=["2x USB-A", "1x USB-C", "1x HDMI 2.1"],
        min_price_egp=46000.0,
        max_price_egp=48000.0,
        previous_min_price_egp=None,
        cheapest_store="elbadr",
        price_spread_egp=2000.0,
        stores_count=1,
        in_stock=True,
        available_stores=["elbadr"],
        admin_overridden_fields=[],
        offers=[],
        review_sources=[],
        community_pros_cons=[],
        pros_en=[],
        pros_ar=[],
        cons_en=[],
        cons_ar=[],
        laptop_added_at=now,
        price_updated_at=now,
        price_checked_at=now,
        created_at=now,
        updated_at=now,
    )
    snap = snapshot_laptop_columns(laptop)
    initial_metrics = compute_laptop_metrics(build_metrics_engine_input(snap, prefer_snapshot_price=True))
    topsis = initial_metrics["topsis_inputs"]
    laptop.metrics = LaptopMetrics(
        laptop_id=laptop_id,
        cpu_score=topsis["cpu_score"],
        gpu_score=topsis["gpu_score"],
        gpu_compute_score=topsis["gpu_compute_score"],
        vram_score=topsis["vram_score"],
        silicon_index=topsis["silicon_index"],
        power_therm_score=topsis["power_therm_score"],
        display_score=topsis["display_score"],
        display_gaming_score=topsis["display_gaming_score"],
        display_creator_score=topsis["display_creator_score"],
        mobility_score=topsis["mobility_score"],
        battery_score=topsis["battery_score"],
        portability_score=topsis["portability_score"],
        longevity_score=topsis["longevity_score"],
        upgradeability_score=topsis["upgradeability_score"],
        build_quality_score=topsis["build_quality_score"],
        ergonomics_score=topsis["ergonomics_score"],
        connectivity_score=topsis["connectivity_score"],
        community_nlp_score=78.5,
        thermals_score=82.0,
        acoustics_score=79.0,
        build_and_hinges_score=80.0,
        keyboard_and_trackpad_score=81.0,
        real_battery_and_reliability_score=76.0,
        value_score=topsis["value_score"],
        effective_price_egp=46000.0,
        is_recommendable_price=True,
        in_stock_active=True,
        delta_p_watts=10.0,
        simultaneous_load_w=110.0,
        electrical_status="BALANCED",
        estimated_battery_hours=5.5,
        silicon_tier=initial_metrics["silicon"]["tgp_source"],
        display_tier=initial_metrics["display"]["color_gamut_tier"],
        portability_tier=initial_metrics["mobility"]["portability_tier"],
        upgradeability_tier=initial_metrics["longevity"]["upgradeability_tier"],
        is_copilot_plus_pc=False,
        pricing_status="IN_STOCK_ACTIVE",
    )
    return laptop


def test_domain_override_merging_locking_and_metrics_delta():
    merged = merge_admin_overrides(["cpu_cores", "ram_slot_count"], ["min_price_egp", "ram_slot_count"])
    assert merged == ["cpu_cores", "min_price_egp", "ram_slot_count"]

    unlocked = merge_admin_overrides(merged, [], unlock_fields=["cpu_cores"])
    assert unlocked == ["min_price_egp", "ram_slot_count"]

    with pytest.raises(ValueError, match="read-only"):
        validate_editable_updates({"canonical_id": "new-id"})

    with pytest.raises(ValueError, match="not an editable"):
        validate_editable_updates({"unknown_column": 123})

    filtered = filter_locked_fields_for_ingestion(
        {"cpu_cores": 6, "brand": "HP", "min_price_egp": 40000.0},
        ["cpu_cores", "min_price_egp"],
    )
    assert filtered == {"brand": "HP"}

    laptop = _make_sample_laptop()
    before_snap = extract_metrics_snapshot(laptop.metrics)
    updated_snap = snapshot_laptop_columns(laptop)
    updated_snap.update({"ram_slot_count": 2, "ram_max_supported_gb": 64, "min_price_egp": 38000.0})
    after_computed = compute_laptop_metrics(
        build_metrics_engine_input(updated_snap, prefer_snapshot_price=True)
    )["topsis_inputs"]
    delta = compute_metrics_delta(before_snap, after_computed)
    assert delta["upgradeability_score"] > 0
    assert delta["value_score"] > 0


def test_request_schema_forbids_canonical_id_and_empty_patch():
    with pytest.raises(ValidationError):
        AdminLaptopUpdateRequest(canonical_id="other-id", cpu_cores=12)

    with pytest.raises(ValidationError):
        AdminLaptopUpdateRequest()

    with pytest.raises(ValidationError):
        AdminLaptopUpdateRequest(min_price_egp=50000, max_price_egp=40000)


@pytest.mark.asyncio
async def test_admin_laptop_edit_service_recomputes_topsis_preserves_reviews_and_clears_caches(monkeypatch):
    laptop = _make_sample_laptop()
    fake_session = MagicMock()
    fake_session.commit = AsyncMock()
    fake_session.flush = AsyncMock()

    fake_cache = MagicMock()
    fake_cache.clear_prefix = AsyncMock()

    monkeypatch.setattr(
        "app.repositories.laptop_repository.LaptopRepository.get_by_canonical_id",
        AsyncMock(return_value=laptop),
    )

    service = AdminLaptopEditService(cache=fake_cache)
    resp = await service.update_laptop_specs(
        session=fake_session,
        canonical_id=laptop.canonical_id,
        request=AdminLaptopUpdateRequest(
            ram_slot_count=2,
            ram_max_supported_gb=64,
            storage_slot_count=2,
            min_price_egp=39000.0,
        ),
    )

    assert resp.canonical_id == laptop.canonical_id
    assert resp.admin_overridden_fields == [
        "min_price_egp",
        "ram_max_supported_gb",
        "ram_slot_count",
        "storage_slot_count",
    ]
    assert resp.metrics_after.upgradeability_score > resp.metrics_before.upgradeability_score
    assert resp.metrics_after.value_score > resp.metrics_before.value_score
    # Community review scores must stay intact after hardware rescore
    assert resp.metrics_after.community_nlp_score == 78.5
    assert float(laptop.metrics.thermals_score) == 82.0
    assert float(laptop.previous_min_price_egp) == 46000.0
    fake_session.commit.assert_awaited_once()
    cleared_prefixes = {call.args[0] for call in fake_cache.clear_prefix.await_args_list}
    assert cleared_prefixes == {"catalog:browse", "catalog:laptop", "catalog:recommendation", "catalog:price_history"}


@pytest.mark.asyncio
async def test_admin_laptop_edit_service_raises_404_for_missing_laptop(monkeypatch):
    fake_session = MagicMock()
    monkeypatch.setattr(
        "app.repositories.laptop_repository.LaptopRepository.get_by_canonical_id",
        AsyncMock(return_value=None),
    )

    service = AdminLaptopEditService()
    with pytest.raises(LaptopNotFoundError):
        await service.update_laptop_specs(
            session=fake_session,
            canonical_id="missing_laptop",
            request=AdminLaptopUpdateRequest(cpu_cores=10),
        )


@pytest.mark.asyncio
async def test_seeder_preserves_admin_overridden_fields_during_reingestion():
    existing = _make_sample_laptop()
    existing.ram_slot_count = 2
    existing.cpu_cores = 14
    existing.min_price_egp = 41500.0
    existing.admin_overridden_fields = ["cpu_cores", "min_price_egp", "ram_slot_count"]

    fake_result = MagicMock()
    fake_scalars = MagicMock()
    fake_scalars.all.return_value = [existing]
    fake_result.scalars.return_value = fake_scalars

    fake_session = MagicMock()
    fake_session.execute = AsyncMock(return_value=fake_result)
    fake_session.flush = AsyncMock()
    fake_session.add = MagicMock()

    repo = CatalogSeederRepository(fake_session)
    incoming_catalog = {
        "laptops": [
            {
                "canonical_id": existing.canonical_id,
                "mpn": "C7VS0EA",
                "brand": "HP",
                "laptop_family": "Victus",
                "laptop_model": "Victus 15-fa2035nia",
                "title": "Updated Scrape Title",
                "min_price_egp": 55000.0,
                "specs": {
                    "cpu": {"manufacturer": "Intel", "model": "Core i5-13420H", "cores": 6, "threads": 12},
                    "gpu": {"manufacturer": "NVIDIA", "model": "GeForce RTX 3050", "vram_gb": 6, "integrated": False},
                    "memory": {"capacity_gb": 8, "memory_type": "DDR4", "slot_count": 1},
                    "storage": {"capacity_gb": 512, "storage_type": "SSD", "slot_count": 2},
                    "display": {"size_inches": 15.6, "resolution": "1920x1080", "refresh_rate_hz": 144},
                },
                "offers": [],
            }
        ]
    }

    summary = await repo.upsert_catalog(incoming_catalog)
    assert summary.laptops_updated == 1
    # Locked fields stay intact while unlocked fields update cleanly
    assert existing.ram_slot_count == 2
    assert existing.cpu_cores == 14
    assert float(existing.min_price_egp) == 41500.0
    assert existing.title == "Updated Scrape Title"
    assert existing.storage_slot_count == 2
    assert float(existing.metrics.effective_price_egp) == 41500.0


def test_restore_locked_columns_helper():
    dummy = SimpleNamespace(cpu_cores=6, ram_slot_count=1, title="New Title")
    restore_locked_columns(dummy, {"cpu_cores": 12, "ram_slot_count": 2, "title": "Old"}, ["cpu_cores"])
    assert dummy.cpu_cores == 12
    assert dummy.ram_slot_count == 1
    assert dummy.title == "New Title"


@pytest.mark.asyncio
async def test_admin_laptop_patch_route_auth_validation_and_success(monkeypatch):
    laptop = _make_sample_laptop()
    fake_session = MagicMock()
    fake_session.commit = AsyncMock()
    fake_session.flush = AsyncMock()

    async def override_get_db():
        yield fake_session

    # 1. Unauthenticated caller must be rejected before reaching handler
    app.dependency_overrides.clear()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        unauth = await client.patch(f"/api/v1/admin/laptops/{laptop.canonical_id}", json={"ram_slot_count": 2})
        assert unauth.status_code in (401, 403, 503)

    # 2. Admin caller: canonical_id in body is rejected (422), missing -> 404, valid -> 200
    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[require_admin] = lambda: None
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            bad_ro = await client.patch(
                f"/api/v1/admin/laptops/{laptop.canonical_id}",
                json={"canonical_id": "tampered-id", "ram_slot_count": 2},
            )
            assert bad_ro.status_code == 422

            monkeypatch.setattr(
                "app.repositories.laptop_repository.LaptopRepository.get_by_canonical_id",
                AsyncMock(return_value=None),
            )
            not_found = await client.patch("/api/v1/admin/laptops/does-not-exist", json={"ram_slot_count": 2})
            assert not_found.status_code == 404

            monkeypatch.setattr(
                "app.repositories.laptop_repository.LaptopRepository.get_by_canonical_id",
                AsyncMock(return_value=laptop),
            )
            ok = await client.patch(
                f"/api/v1/admin/laptops/{laptop.canonical_id}",
                json={"ram_slot_count": 2, "ram_max_supported_gb": 64},
            )
            assert ok.status_code == 200
            data = ok.json()
            assert data["canonical_id"] == laptop.canonical_id
            assert "ram_slot_count" in data["admin_overridden_fields"]
            assert data["metrics_after"]["upgradeability_score"] > data["metrics_before"]["upgradeability_score"]
            assert data["laptop"]["memory"]["slot_count"] == 2
            assert data["laptop"]["admin_overridden_fields"] == data["admin_overridden_fields"]
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_admin_laptop_edit_service_no_reviews_preserves_chassis_tier_and_avoids_50_blend(monkeypatch):
    laptop = _make_sample_laptop("laptop_lenovo_ideapad_slim_315irh10_83k100qped")
    laptop.brand = "Lenovo"
    laptop.laptop_family = "IdeaPad Slim 3"
    laptop.has_reviews = False
    laptop.battery_cells = None
    laptop.metrics.community_nlp_score = 56.0
    laptop.metrics.thermals_score = 50.0
    laptop.metrics.acoustics_score = 50.0
    laptop.metrics.build_and_hinges_score = 75.0
    laptop.metrics.keyboard_and_trackpad_score = 50.0
    laptop.metrics.real_battery_and_reliability_score = 50.0
    laptop.metrics.build_quality_score = 90.0

    fake_session = MagicMock()
    fake_session.commit = AsyncMock()
    fake_session.flush = AsyncMock()

    fake_cache = MagicMock()
    fake_cache.clear_prefix = AsyncMock()

    monkeypatch.setattr(
        "app.repositories.laptop_repository.LaptopRepository.get_by_canonical_id",
        AsyncMock(return_value=laptop),
    )

    service = AdminLaptopEditService(cache=fake_cache)
    resp = await service.update_laptop_specs(
        session=fake_session,
        canonical_id=laptop.canonical_id,
        request=AdminLaptopUpdateRequest(battery_cells=3),
    )

    assert resp.metrics_after.build_quality_score == 90.0
    assert resp.metrics_after.community_nlp_score == 56.0
    assert float(laptop.metrics.build_and_hinges_score) == 75.0


@pytest.mark.asyncio
async def test_admin_laptop_edit_scoped_metrics_leaves_untouched_categories_unchanged(monkeypatch):
    laptop = _make_sample_laptop("laptop_hp_victus_fa2013dx8")
    laptop.has_reviews = True
    laptop.battery_capacity_wh = 52.5
    laptop.battery_cells = 3
    laptop.power_adapter_w = 120.0
    laptop.metrics.upgradeability_score = 94.8
    laptop.metrics.build_quality_score = 70.0
    laptop.metrics.build_and_hinges_score = 59.4
    laptop.metrics.community_nlp_score = 70.11

    fake_session = MagicMock()
    fake_session.commit = AsyncMock()
    fake_session.flush = AsyncMock()

    fake_cache = MagicMock()
    fake_cache.clear_prefix = AsyncMock()

    monkeypatch.setattr(
        "app.repositories.laptop_repository.LaptopRepository.get_by_canonical_id",
        AsyncMock(return_value=laptop),
    )

    service = AdminLaptopEditService(cache=fake_cache)
    resp = await service.update_laptop_specs(
        session=fake_session,
        canonical_id=laptop.canonical_id,
        request=AdminLaptopUpdateRequest(
            battery_capacity_wh=70.0,
            battery_cells=4,
            power_adapter_w=200.0,
        ),
    )

    assert resp.metrics_after.battery_score > resp.metrics_before.battery_score
    assert resp.metrics_after.mobility_score > resp.metrics_before.mobility_score
    assert resp.metrics_after.value_score >= resp.metrics_before.value_score
    assert resp.metrics_after.upgradeability_score == 94.8
    assert resp.metrics_after.build_quality_score == 70.0
    assert resp.metrics_delta["upgradeability_score"] == 0.0
    assert resp.metrics_delta["build_quality_score"] == 0.0
    assert resp.metrics_delta["cpu_score"] == 0.0
    assert resp.metrics_delta["gpu_score"] == 0.0
    assert resp.metrics_delta["display_score"] == 0.0
