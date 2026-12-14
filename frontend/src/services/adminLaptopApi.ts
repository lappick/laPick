import { getAccessToken } from './usersApi'
import { generateIdempotencyKey, IDEMPOTENCY_HEADER } from '../utils/idempotency'
import type { FullLaptopDetailResponse } from '../types/api'

const ADMIN_LAPTOPS_BASE = '/api/v1/admin/laptops'

export interface MetricsScoreSnapshot {
  cpu_score?: number | null
  gpu_score?: number | null
  silicon_index?: number | null
  power_therm_score?: number | null
  display_score?: number | null
  mobility_score?: number | null
  longevity_score?: number | null
  ergonomics_score?: number | null
  connectivity_score?: number | null
  community_nlp_score?: number | null
  value_score?: number | null
  gpu_compute_score?: number | null
  vram_score?: number | null
  display_gaming_score?: number | null
  display_creator_score?: number | null
  battery_score?: number | null
  portability_score?: number | null
  upgradeability_score?: number | null
  build_quality_score?: number | null
  effective_price_egp?: number | null
  silicon_tier?: string | null
  display_tier?: string | null
  portability_tier?: string | null
  upgradeability_tier?: string | null
}

export interface AdminLaptopUpdatePayload {
  mpn?: string | null
  brand?: string
  laptop_family?: string | null
  laptop_model?: string
  title?: string
  thumbnail_url?: string | null
  base_color?: string | null
  color?: string | null
  form_factor?: string
  market_positioning?: string | null
  release_year?: number | null
  warranty?: string | null
  warranty_years?: number | null
  is_bundle?: boolean
  cpu_manufacturer?: string
  cpu_line?: string | null
  cpu_model?: string
  cpu_series?: string | null
  cpu_full_name?: string | null
  cpu_cores?: number
  cpu_threads?: number
  cpu_base_clock_ghz?: number | null
  cpu_boost_clock_ghz?: number | null
  cpu_cache_mb?: number | null
  cpu_base_power_w?: number | null
  cpu_npu_tops?: number | null
  cpu_microarchitecture?: string | null
  gpu_manufacturer?: string
  gpu_model?: string
  gpu_variant?: string | null
  gpu_vram_gb?: number | null
  gpu_vram_type?: string | null
  gpu_tdp_w?: number | null
  gpu_integrated?: boolean
  gpu_ai_tops?: number | null
  gpu_igpu_model?: string | null
  ram_capacity_gb?: number
  ram_type?: string
  ram_speed_mhz?: number | null
  ram_slot_count?: number | null
  ram_max_supported_gb?: number | null
  ram_is_soldered?: boolean
  ram_channels?: string | null
  storage_capacity_gb?: number
  storage_type?: string
  storage_interface?: string | null
  storage_slot_count?: number | null
  display_size_inches?: number
  display_resolution?: string
  display_width?: number
  display_height?: number
  display_panel_type?: string | null
  display_refresh_rate_hz?: number
  display_aspect_ratio?: string | null
  display_brightness_nits?: number | null
  display_color_gamut?: string | null
  display_touchscreen?: boolean
  display_hdr?: boolean
  battery_capacity_wh?: number | null
  battery_cells?: number | null
  power_adapter_w?: number | null
  fast_charging?: boolean
  usb_c_pd_charging?: boolean
  weight_kg?: number | null
  width_mm?: number | null
  depth_mm?: number | null
  height_mm?: number | null
  has_backlit_keyboard?: boolean
  keyboard_backlight_type?: string | null
  has_fingerprint?: boolean
  has_copilot_key?: boolean
  security_features?: string[]
  speaker_count?: number
  audio_system?: string | null
  webcam_resolution?: string | null
  has_ir_camera?: boolean
  has_privacy_shutter?: boolean
  wifi?: string | null
  bluetooth?: string | null
  has_ethernet?: boolean
  ethernet_speed?: string | null
  has_card_reader?: boolean
  operating_system?: string | null
  ports?: string[];
  min_price_egp?: number;
  max_price_egp?: number | null;
  cheapest_store?: string;
  in_stock?: boolean;
  unlock_fields?: string[];
}

export interface AdminLaptopUpdateResponse {
  canonical_id: string
  updated_fields: string[]
  admin_overridden_fields: string[]
  metrics_before: MetricsScoreSnapshot
  metrics_after: MetricsScoreSnapshot
  metrics_delta: Record<string, number>
  laptop: FullLaptopDetailResponse
}

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const raw = (await response.text()).trim()
    if (!raw) return `Request failed (${response.status})`
    const parsed = JSON.parse(raw) as { detail?: string | Array<{ msg?: string }>; message?: string }
    if (Array.isArray(parsed.detail)) {
      return parsed.detail.map((d) => d.msg).filter(Boolean).join('; ') || `Request failed (${response.status})`
    }
    return parsed.detail || parsed.message || `Request failed (${response.status})`
  } catch {
    return `Request failed (${response.status})`
  }
}

export async function updateAdminLaptopSpecs(
  canonicalId: string,
  payload: AdminLaptopUpdatePayload,
  idempotencyKey = generateIdempotencyKey(),
): Promise<AdminLaptopUpdateResponse> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    [IDEMPOTENCY_HEADER]: idempotencyKey,
  }
  const token = getAccessToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(
    `${ADMIN_LAPTOPS_BASE}/${encodeURIComponent(canonicalId)}`,
    {
      method: 'PATCH',
      headers,
      credentials: 'include',
      body: JSON.stringify(payload),
    },
  )

  if (!response.ok) {
    throw new Error(await parseErrorDetail(response))
  }
  return response.json()
}
