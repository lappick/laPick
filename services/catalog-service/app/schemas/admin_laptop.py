"""Pydantic request and response contracts for Admin Laptop Spec & Price editing."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.domain.admin_laptop_edit import EDITABLE_SPEC_FIELDS
from app.schemas.laptop import FullLaptopDetailResponse


class AdminLaptopUpdateRequest(BaseModel):
    """Partial update schema allowing admins to edit any spec or pricing field except canonical_id."""

    model_config = ConfigDict(extra="forbid")

    # Identity & Presentation (canonical_id intentionally excluded and forbidden)
    mpn: str | None = Field(default=None, max_length=100)
    brand: str | None = Field(default=None, min_length=1, max_length=50)
    laptop_family: str | None = Field(default=None, max_length=100)
    laptop_model: str | None = Field(default=None, min_length=1, max_length=150)
    title: str | None = Field(default=None, min_length=1, max_length=500)
    thumbnail_url: str | None = None
    base_color: str | None = Field(default=None, max_length=50)
    color: str | None = Field(default=None, max_length=50)
    form_factor: str | None = Field(default=None, min_length=1, max_length=50)
    market_positioning: str | None = Field(default=None, max_length=50)
    release_year: int | None = Field(default=None, ge=2015, le=2035)
    warranty: str | None = Field(default=None, max_length=100)
    warranty_years: int | None = Field(default=None, ge=0, le=10)
    is_bundle: bool | None = None

    # CPU Specifications
    cpu_manufacturer: str | None = Field(default=None, min_length=1, max_length=50)
    cpu_line: str | None = Field(default=None, max_length=50)
    cpu_model: str | None = Field(default=None, min_length=1, max_length=100)
    cpu_series: str | None = Field(default=None, max_length=50)
    cpu_full_name: str | None = Field(default=None, max_length=120)
    cpu_cores: int | None = Field(default=None, ge=1, le=128)
    cpu_threads: int | None = Field(default=None, ge=1, le=256)
    cpu_base_clock_ghz: float | None = Field(default=None, gt=0.0, le=10.0)
    cpu_boost_clock_ghz: float | None = Field(default=None, gt=0.0, le=10.0)
    cpu_cache_mb: int | None = Field(default=None, ge=0, le=512)
    cpu_base_power_w: int | None = Field(default=None, ge=1, le=300)
    cpu_npu_tops: float | None = Field(default=None, ge=0.0, le=500.0)
    cpu_microarchitecture: str | None = Field(default=None, max_length=50)

    # GPU Specifications
    gpu_manufacturer: str | None = Field(default=None, min_length=1, max_length=50)
    gpu_model: str | None = Field(default=None, min_length=1, max_length=100)
    gpu_variant: str | None = Field(default=None, max_length=50)
    gpu_vram_gb: int | None = Field(default=None, ge=0, le=128)
    gpu_vram_type: str | None = Field(default=None, max_length=20)
    gpu_tdp_w: int | None = Field(default=None, ge=0, le=300)
    gpu_integrated: bool | None = None
    gpu_ai_tops: int | None = Field(default=None, ge=0, le=5000)
    gpu_igpu_model: str | None = Field(default=None, max_length=100)

    # Memory (RAM)
    ram_capacity_gb: int | None = Field(default=None, ge=1, le=512)
    ram_type: str | None = Field(default=None, min_length=1, max_length=20)
    ram_speed_mhz: int | None = Field(default=None, ge=800, le=16000)
    ram_slot_count: int | None = Field(default=None, ge=0, le=8)
    ram_max_supported_gb: int | None = Field(default=None, ge=1, le=1024)
    ram_is_soldered: bool | None = None
    ram_channels: str | None = Field(default=None, max_length=30)

    # Storage
    storage_capacity_gb: int | None = Field(default=None, ge=16, le=32768)
    storage_type: str | None = Field(default=None, min_length=1, max_length=20)
    storage_interface: str | None = Field(default=None, max_length=50)
    storage_slot_count: int | None = Field(default=None, ge=0, le=8)

    # Display
    display_size_inches: float | None = Field(default=None, ge=8.0, le=24.0)
    display_resolution: str | None = Field(default=None, min_length=3, max_length=30)
    display_width: int | None = Field(default=None, ge=640, le=16384)
    display_height: int | None = Field(default=None, ge=480, le=16384)
    display_panel_type: str | None = Field(default=None, max_length=30)
    display_refresh_rate_hz: int | None = Field(default=None, ge=30, le=600)
    display_aspect_ratio: str | None = Field(default=None, max_length=20)
    display_brightness_nits: int | None = Field(default=None, ge=50, le=3000)
    display_color_gamut: str | None = Field(default=None, max_length=50)
    display_touchscreen: bool | None = None
    display_hdr: bool | None = None

    # Power & Battery
    battery_capacity_wh: float | None = Field(default=None, gt=0.0, le=200.0)
    battery_cells: int | None = Field(default=None, ge=1, le=12)
    power_adapter_w: float | None = Field(default=None, gt=0.0, le=500.0)
    fast_charging: bool | None = None
    usb_c_pd_charging: bool | None = None

    # Physical Dimensions
    weight_kg: float | None = Field(default=None, gt=0.0, le=10.0)
    width_mm: float | None = Field(default=None, gt=0.0, le=1000.0)
    depth_mm: float | None = Field(default=None, gt=0.0, le=1000.0)
    height_mm: float | None = Field(default=None, gt=0.0, le=200.0)

    # Build, Audio & Webcam
    has_backlit_keyboard: bool | None = None
    keyboard_backlight_type: str | None = Field(default=None, max_length=50)
    has_fingerprint: bool | None = None
    has_copilot_key: bool | None = None
    security_features: list[str] | None = None
    speaker_count: int | None = Field(default=None, ge=0, le=16)
    audio_system: str | None = Field(default=None, max_length=50)
    webcam_resolution: str | None = Field(default=None, max_length=30)
    has_ir_camera: bool | None = None
    has_privacy_shutter: bool | None = None

    # Connectivity & OS
    wifi: str | None = Field(default=None, max_length=50)
    bluetooth: str | None = Field(default=None, max_length=50)
    has_ethernet: bool | None = None
    ethernet_speed: str | None = Field(default=None, max_length=30)
    has_card_reader: bool | None = None
    operating_system: str | None = Field(default=None, max_length=50)
    ports: list[str] | None = None

    # Pricing & Stock Availability
    min_price_egp: float | None = Field(default=None, gt=0.0, le=2000000.0)
    max_price_egp: float | None = Field(default=None, gt=0.0, le=2000000.0)
    cheapest_store: str | None = Field(default=None, min_length=1, max_length=50)
    in_stock: bool | None = None

    # Optional list of previously overridden fields to unlock for future automated scrapes
    unlock_fields: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_non_empty_and_consistency(self) -> "AdminLaptopUpdateRequest":
        """Ensure at least one edit or unlock action is supplied and field values are consistent."""
        provided_fields = set(self.model_fields_set) - {"unlock_fields"}
        if not provided_fields and not self.unlock_fields:
            raise ValueError("At least one editable field or unlock_fields entry must be provided.")
        for field in self.unlock_fields:
            if field not in EDITABLE_SPEC_FIELDS:
                raise ValueError(f"Unknown field in unlock_fields: '{field}'.")
        if (
            self.min_price_egp is not None
            and self.max_price_egp is not None
            and self.max_price_egp < self.min_price_egp
        ):
            raise ValueError("max_price_egp must be greater than or equal to min_price_egp.")
        return self

    def extract_field_updates(self) -> dict[str, Any]:
        """Return only explicitly supplied editable column updates."""
        updates: dict[str, Any] = {}
        for field_name in self.model_fields_set:
            if field_name == "unlock_fields":
                continue
            updates[field_name] = getattr(self, field_name)
        return updates


class MetricsScoreSnapshot(BaseModel):
    """Compact snapshot of computed TOPSIS score dimensions and tiers."""

    cpu_score: float | None = None
    gpu_score: float | None = None
    silicon_index: float | None = None
    power_therm_score: float | None = None
    display_score: float | None = None
    mobility_score: float | None = None
    longevity_score: float | None = None
    ergonomics_score: float | None = None
    connectivity_score: float | None = None
    community_nlp_score: float | None = None
    value_score: float | None = None
    gpu_compute_score: float | None = None
    vram_score: float | None = None
    display_gaming_score: float | None = None
    display_creator_score: float | None = None
    battery_score: float | None = None
    portability_score: float | None = None
    upgradeability_score: float | None = None
    build_quality_score: float | None = None
    effective_price_egp: float | None = None
    silicon_tier: str | None = None
    display_tier: str | None = None
    portability_tier: str | None = None
    upgradeability_tier: str | None = None


class AdminLaptopUpdateResponse(BaseModel):
    """Response returned after updating laptop specs/price and recomputing TOPSIS scores."""

    canonical_id: str
    updated_fields: list[str]
    admin_overridden_fields: list[str]
    metrics_before: MetricsScoreSnapshot
    metrics_after: MetricsScoreSnapshot
    metrics_delta: dict[str, float]
    laptop: FullLaptopDetailResponse
