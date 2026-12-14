"""Pure domain logic for admin laptop specification edits, locks, and metrics preparation."""

from __future__ import annotations

from collections.abc import Iterable
from typing import Any

READONLY_FIELDS: frozenset[str] = frozenset(
    {
        "id",
        "canonical_id",
        "created_at",
        "updated_at",
        "laptop_added_at",
        "admin_overridden_fields",
    }
)

EDITABLE_SPEC_FIELDS: frozenset[str] = frozenset(
    {
        # Identity & Presentation
        "mpn",
        "brand",
        "laptop_family",
        "laptop_model",
        "title",
        "thumbnail_url",
        "base_color",
        "color",
        "form_factor",
        "market_positioning",
        "release_year",
        "warranty",
        "warranty_years",
        "is_bundle",
        # CPU
        "cpu_manufacturer",
        "cpu_line",
        "cpu_model",
        "cpu_series",
        "cpu_full_name",
        "cpu_cores",
        "cpu_threads",
        "cpu_base_clock_ghz",
        "cpu_boost_clock_ghz",
        "cpu_cache_mb",
        "cpu_base_power_w",
        "cpu_npu_tops",
        "cpu_microarchitecture",
        # GPU
        "gpu_manufacturer",
        "gpu_model",
        "gpu_variant",
        "gpu_vram_gb",
        "gpu_vram_type",
        "gpu_tdp_w",
        "gpu_integrated",
        "gpu_ai_tops",
        "gpu_igpu_model",
        # Memory (RAM)
        "ram_capacity_gb",
        "ram_type",
        "ram_speed_mhz",
        "ram_slot_count",
        "ram_max_supported_gb",
        "ram_is_soldered",
        "ram_channels",
        # Storage
        "storage_capacity_gb",
        "storage_type",
        "storage_interface",
        "storage_slot_count",
        # Display
        "display_size_inches",
        "display_resolution",
        "display_width",
        "display_height",
        "display_panel_type",
        "display_refresh_rate_hz",
        "display_aspect_ratio",
        "display_brightness_nits",
        "display_color_gamut",
        "display_touchscreen",
        "display_hdr",
        # Power & Battery
        "battery_capacity_wh",
        "battery_cells",
        "power_adapter_w",
        "fast_charging",
        "usb_c_pd_charging",
        # Physical
        "weight_kg",
        "width_mm",
        "depth_mm",
        "height_mm",
        # Build, Security, Audio & Webcam
        "has_backlit_keyboard",
        "keyboard_backlight_type",
        "has_fingerprint",
        "has_copilot_key",
        "security_features",
        "speaker_count",
        "audio_system",
        "webcam_resolution",
        "has_ir_camera",
        "has_privacy_shutter",
        # Connectivity & OS
        "wifi",
        "bluetooth",
        "has_ethernet",
        "ethernet_speed",
        "has_card_reader",
        "operating_system",
        "ports",
        # Pricing & Availability
        "min_price_egp",
        "max_price_egp",
        "cheapest_store",
        "in_stock",
    }
)

ALL_LAPTOP_COLUMN_SNAPSHOT_FIELDS: tuple[str, ...] = (
    "canonical_id",
    "chassis_key",
    *sorted(EDITABLE_SPEC_FIELDS),
)

TOPSIS_NUMERIC_SCORE_FIELDS: tuple[str, ...] = (
    "cpu_score",
    "gpu_score",
    "silicon_index",
    "power_therm_score",
    "display_score",
    "mobility_score",
    "longevity_score",
    "ergonomics_score",
    "connectivity_score",
    "community_nlp_score",
    "value_score",
    "gpu_compute_score",
    "vram_score",
    "display_gaming_score",
    "display_creator_score",
    "battery_score",
    "portability_score",
    "upgradeability_score",
    "build_quality_score",
    "effective_price_egp",
)


def merge_admin_overrides(
    existing_overrides: Iterable[str] | None,
    updated_fields: Iterable[str],
    unlock_fields: Iterable[str] = (),
) -> list[str]:
    """Merge newly edited field names into the admin lock set and remove explicitly unlocked fields."""
    merged = {
        str(field).strip()
        for field in (existing_overrides or ())
        if str(field).strip() in EDITABLE_SPEC_FIELDS
    }
    for field in updated_fields:
        clean = str(field).strip()
        if clean in EDITABLE_SPEC_FIELDS:
            merged.add(clean)
    for field in unlock_fields:
        merged.discard(str(field).strip())
    return sorted(merged)


def validate_editable_updates(raw_updates: dict[str, Any]) -> dict[str, Any]:
    """Validate and normalize partial field updates, rejecting read-only or unknown columns."""
    validated: dict[str, Any] = {}
    for key, value in raw_updates.items():
        if key in READONLY_FIELDS:
            raise ValueError(f"Field '{key}' is read-only and cannot be modified.")
        if key not in EDITABLE_SPEC_FIELDS:
            raise ValueError(f"Field '{key}' is not an editable laptop attribute.")
        validated[key] = value
    return validated


def snapshot_laptop_columns(laptop: Any) -> dict[str, Any]:
    """Capture editable and identity column values from a LaptopConfiguration entity."""
    snapshot: dict[str, Any] = {}
    for field in ALL_LAPTOP_COLUMN_SNAPSHOT_FIELDS:
        snapshot[field] = getattr(laptop, field, None)
    return snapshot


def restore_locked_columns(laptop: Any, locked_snapshot: dict[str, Any], overridden_fields: Iterable[str]) -> None:
    """Restore admin-locked column values onto a laptop entity after an automated scrape population."""
    locked_set = {str(f).strip() for f in (overridden_fields or ()) if str(f).strip() in EDITABLE_SPEC_FIELDS}
    for field in locked_set:
        if field in locked_snapshot:
            setattr(laptop, field, locked_snapshot[field])


def filter_locked_fields_for_ingestion(
    incoming_values: dict[str, Any],
    overridden_fields: Iterable[str] | None,
) -> dict[str, Any]:
    """Strip keys that are admin-locked so ingestion/price-sync cannot overwrite manual curations."""
    locked_set = {str(f).strip() for f in (overridden_fields or ())}
    return {key: val for key, val in incoming_values.items() if key not in locked_set}


def build_metrics_engine_input(
    snapshot: dict[str, Any],
    offers: list[dict[str, Any]] | None = None,
    community_reviews: dict[str, Any] | None = None,
    *,
    prefer_snapshot_price: bool = False,
    inferred_material_score: float | None = None,
) -> dict[str, Any]:
    """Convert flat LaptopConfiguration fields into the nested dictionary expected by compute_laptop_metrics()."""
    min_price = float(snapshot.get("min_price_egp") or 0.0)
    max_price = (
        float(snapshot["max_price_egp"])
        if snapshot.get("max_price_egp") is not None
        else min_price
    )
    in_stock = bool(snapshot.get("in_stock", True))

    if prefer_snapshot_price or not offers:
        effective_offers = (
            [
                {
                    "store_key": snapshot.get("cheapest_store") or "admin",
                    "price_egp": min_price,
                    "in_stock": in_stock,
                    "is_valid_price": min_price >= 5000,
                }
            ]
            if min_price > 0
            else []
        )
    else:
        effective_offers = offers

    ram_speed = snapshot.get("ram_speed_mhz")
    speed_str = f"{ram_speed} MT/s" if ram_speed else None

    if inferred_material_score is not None and inferred_material_score >= 80.0:
        chassis_material: str | None = "Aluminum"
    elif inferred_material_score is not None and inferred_material_score >= 65.0:
        chassis_material = "PC-ABS"
    else:
        chassis_material = None

    payload: dict[str, Any] = {
        "canonical_id": snapshot.get("canonical_id") or "",
        "title": snapshot.get("title") or snapshot.get("laptop_model") or "",
        "laptop_family": snapshot.get("laptop_family"),
        "min_price_egp": min_price,
        "max_price_egp": max_price,
        "cheapest_store": snapshot.get("cheapest_store"),
        "price_spread_egp": max(0.0, max_price - min_price) if min_price > 0 else 0.0,
        "offers": effective_offers,
        "specs": {
            "identity": {
                "brand": snapshot.get("brand"),
                "laptop_family": snapshot.get("laptop_family"),
                "laptop_model": snapshot.get("laptop_model"),
                "manufacturer_part_number": snapshot.get("mpn"),
                "release_year": snapshot.get("release_year"),
            },
            "cpu": {
                "manufacturer": snapshot.get("cpu_manufacturer"),
                "line": snapshot.get("cpu_line"),
                "model": snapshot.get("cpu_model"),
                "series": snapshot.get("cpu_series"),
                "full_name": snapshot.get("cpu_full_name"),
                "cores": snapshot.get("cpu_cores"),
                "threads": snapshot.get("cpu_threads"),
                "clock_base_ghz": (
                    float(snapshot["cpu_base_clock_ghz"])
                    if snapshot.get("cpu_base_clock_ghz") is not None
                    else None
                ),
                "clock_boost_ghz": (
                    float(snapshot["cpu_boost_clock_ghz"])
                    if snapshot.get("cpu_boost_clock_ghz") is not None
                    else None
                ),
                "cache_mb": snapshot.get("cpu_cache_mb"),
                "base_power_w": snapshot.get("cpu_base_power_w"),
                "npu_tops": (
                    float(snapshot["cpu_npu_tops"])
                    if snapshot.get("cpu_npu_tops") is not None
                    else None
                ),
                "microarchitecture": snapshot.get("cpu_microarchitecture"),
            },
            "gpu": {
                "manufacturer": snapshot.get("gpu_manufacturer"),
                "model": snapshot.get("gpu_model"),
                "variant": snapshot.get("gpu_variant"),
                "vram_gb": snapshot.get("gpu_vram_gb"),
                "vram_type": snapshot.get("gpu_vram_type"),
                "tdp_w": snapshot.get("gpu_tdp_w"),
                "integrated": bool(snapshot.get("gpu_integrated", False)),
                "ai_tops": snapshot.get("gpu_ai_tops"),
                "igpu_model": snapshot.get("gpu_igpu_model"),
            },
            "memory": {
                "capacity_gb": snapshot.get("ram_capacity_gb"),
                "memory_type": snapshot.get("ram_type"),
                "speed": speed_str,
                "slot_count": snapshot.get("ram_slot_count"),
                "max_supported_gb": snapshot.get("ram_max_supported_gb"),
                "is_soldered": bool(snapshot.get("ram_is_soldered", False)),
                "channels": snapshot.get("ram_channels"),
            },
            "storage": {
                "capacity_gb": snapshot.get("storage_capacity_gb"),
                "storage_type": snapshot.get("storage_type"),
                "interface": snapshot.get("storage_interface"),
                "slot_count": snapshot.get("storage_slot_count"),
            },
            "display": {
                "size_inches": (
                    float(snapshot["display_size_inches"])
                    if snapshot.get("display_size_inches") is not None
                    else None
                ),
                "resolution": snapshot.get("display_resolution"),
                "resolution_width": snapshot.get("display_width"),
                "resolution_height": snapshot.get("display_height"),
                "panel_type": snapshot.get("display_panel_type"),
                "refresh_rate_hz": snapshot.get("display_refresh_rate_hz"),
                "aspect_ratio": snapshot.get("display_aspect_ratio"),
                "brightness_nits": snapshot.get("display_brightness_nits"),
                "color_gamut": snapshot.get("display_color_gamut"),
                "touchscreen": bool(snapshot.get("display_touchscreen", False)),
                "hdr": bool(snapshot.get("display_hdr", False)),
            },
            "power_battery": {
                "battery_capacity_wh": (
                    float(snapshot["battery_capacity_wh"])
                    if snapshot.get("battery_capacity_wh") is not None
                    else None
                ),
                "battery_cells": snapshot.get("battery_cells"),
                "power_adapter_w": (
                    float(snapshot["power_adapter_w"])
                    if snapshot.get("power_adapter_w") is not None
                    else None
                ),
                "fast_charging": bool(snapshot.get("fast_charging", False)),
                "usb_c_pd_charging": bool(snapshot.get("usb_c_pd_charging", False)),
            },
            "physical": {
                "weight_kg": (
                    float(snapshot["weight_kg"])
                    if snapshot.get("weight_kg") is not None
                    else None
                ),
                "width_mm": (
                    float(snapshot["width_mm"])
                    if snapshot.get("width_mm") is not None
                    else None
                ),
                "depth_mm": (
                    float(snapshot["depth_mm"])
                    if snapshot.get("depth_mm") is not None
                    else None
                ),
                "height_mm": (
                    float(snapshot["height_mm"])
                    if snapshot.get("height_mm") is not None
                    else None
                ),
            },
            "build_security": {
                "has_backlit_keyboard": bool(snapshot.get("has_backlit_keyboard", False)),
                "keyboard_backlight_type": snapshot.get("keyboard_backlight_type"),
                "has_fingerprint": bool(snapshot.get("has_fingerprint", False)),
                "has_copilot_key": bool(snapshot.get("has_copilot_key", False)),
                "chassis_material": chassis_material,
                "security_features": list(snapshot.get("security_features") or []),
            },
            "audio_webcam": {
                "speaker_count": snapshot.get("speaker_count"),
                "audio_system": snapshot.get("audio_system"),
                "webcam_resolution": snapshot.get("webcam_resolution"),
                "has_ir_camera": bool(snapshot.get("has_ir_camera", False)),
                "has_privacy_shutter": bool(snapshot.get("has_privacy_shutter", False)),
            },
            "connectivity": {
                "wifi": snapshot.get("wifi"),
                "bluetooth": snapshot.get("bluetooth"),
                "ethernet": bool(snapshot.get("has_ethernet", False)),
                "ethernet_speed": snapshot.get("ethernet_speed"),
                "has_card_reader": bool(snapshot.get("has_card_reader", False)),
                "usb_c_power_delivery": bool(snapshot.get("usb_c_pd_charging", False)),
                "ports": list(snapshot.get("ports") or []),
            },
            "operating_system": {
                "name": snapshot.get("operating_system"),
            },
        },
    }
    if community_reviews:
        payload["derived_metrics"] = {"community_reviews": community_reviews}
    return payload


def extract_metrics_snapshot(metrics: Any) -> dict[str, Any]:
    """Extract a normalized numeric and tier snapshot from a LaptopMetrics instance or dict."""
    if metrics is None:
        return {}
    getter = metrics.get if isinstance(metrics, dict) else lambda attr: getattr(metrics, attr, None)
    snap: dict[str, Any] = {}
    for field in TOPSIS_NUMERIC_SCORE_FIELDS:
        val = getter(field)
        snap[field] = round(float(val), 2) if val is not None else None
    for tier_field in ("silicon_tier", "display_tier", "portability_tier", "upgradeability_tier"):
        snap[tier_field] = getter(tier_field)
    return snap


def compute_metrics_delta(
    before: dict[str, Any],
    after: dict[str, Any],
) -> dict[str, float]:
    """Compute signed numeric score changes (after - before) across TOPSIS dimensions."""
    deltas: dict[str, float] = {}
    for field in TOPSIS_NUMERIC_SCORE_FIELDS:
        b_val = before.get(field)
        a_val = after.get(field)
        if b_val is not None and a_val is not None:
            diff = round(float(a_val) - float(b_val), 2)
            deltas[field] = diff
    return deltas


_VALUE_SCORE_TRIGGER_METRICS = frozenset(
    {
        "cpu_score",
        "gpu_score",
        "display_score",
        "longevity_score",
        "mobility_score",
        "build_quality_score",
        "effective_price_egp",
        "value_score",
    }
)

_ERGONOMICS_FIELDS = frozenset(
    {
        "has_backlit_keyboard",
        "keyboard_backlight_type",
        "has_fingerprint",
        "has_copilot_key",
        "security_features",
        "speaker_count",
        "audio_system",
        "webcam_resolution",
        "has_ir_camera",
        "has_privacy_shutter",
        "release_year",
    }
)

_CONNECTIVITY_FIELDS = frozenset(
    {
        "wifi",
        "bluetooth",
        "has_ethernet",
        "ethernet_speed",
        "has_card_reader",
        "ports",
    }
)

_PHYSICAL_FIELDS = frozenset({"weight_kg", "width_mm", "depth_mm", "height_mm"})
_PRICING_FIELDS = frozenset({"min_price_egp", "max_price_egp", "cheapest_store", "in_stock"})
_BATTERY_FIELDS = frozenset(
    {"battery_capacity_wh", "battery_cells", "fast_charging", "usb_c_pd_charging"}
)


def get_affected_metric_columns(edited_fields: Iterable[str]) -> set[str]:
    """Map edited LaptopConfiguration columns to the exact LaptopMetrics columns they affect."""
    affected: set[str] = set()
    for field in edited_fields:
        if field.startswith("cpu_"):
            affected.update(
                {
                    "cpu_score",
                    "silicon_index",
                    "silicon_tier",
                    "is_copilot_plus_pc",
                    "power_therm_score",
                    "delta_p_watts",
                    "simultaneous_load_w",
                    "electrical_status",
                    "battery_score",
                    "mobility_score",
                    "estimated_battery_hours",
                }
            )
        elif field.startswith("gpu_"):
            affected.update(
                {
                    "gpu_score",
                    "gpu_compute_score",
                    "vram_score",
                    "silicon_index",
                    "silicon_tier",
                    "power_therm_score",
                    "delta_p_watts",
                    "simultaneous_load_w",
                    "electrical_status",
                }
            )
        elif field.startswith(("ram_", "storage_")):
            affected.update({"upgradeability_score", "longevity_score", "upgradeability_tier"})
        elif field.startswith("display_"):
            affected.update(
                {"display_score", "display_gaming_score", "display_creator_score", "display_tier"}
            )
            if field == "display_size_inches":
                affected.update({"portability_score", "mobility_score", "portability_tier"})
        elif field in _BATTERY_FIELDS:
            affected.update({"battery_score", "mobility_score", "estimated_battery_hours"})
        elif field == "power_adapter_w":
            affected.update(
                {"power_therm_score", "delta_p_watts", "simultaneous_load_w", "electrical_status"}
            )
        elif field in _PHYSICAL_FIELDS:
            affected.update({"portability_score", "mobility_score", "portability_tier"})
        elif field in _ERGONOMICS_FIELDS:
            affected.add("ergonomics_score")
            if field == "has_copilot_key":
                affected.add("is_copilot_plus_pc")
        elif field in _CONNECTIVITY_FIELDS:
            affected.add("connectivity_score")
        elif field in _PRICING_FIELDS:
            affected.update(
                {
                    "effective_price_egp",
                    "is_recommendable_price",
                    "in_stock_active",
                    "pricing_status",
                    "value_score",
                }
            )
        elif field == "laptop_family":
            affected.add("build_quality_score")
    return affected


def should_recompute_value_score(
    edited_fields: Iterable[str],
    affected_metrics: set[str],
) -> bool:
    """Return True if value_score should be recalculated from merged hardware scores and price."""
    if affected_metrics & _VALUE_SCORE_TRIGGER_METRICS:
        return True
    field_set = set(edited_fields)
    return "ram_capacity_gb" in field_set or "gpu_integrated" in field_set
