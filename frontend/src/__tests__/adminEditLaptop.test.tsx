import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AdminEditLaptopModal } from '../components/AdminEditLaptopModal'
import { LaptopCard } from '../components/LaptopCard'
import { updateAdminLaptopSpecs } from '../services/adminLaptopApi'
import {
  buildAdminPatchPayload,
  detailToFormValues,
  validateAdminForm,
} from '../config/adminLaptopFields'
import { UserSessionProvider } from '../context/UserSessionContext'
import { clearTokens, storeTokens } from '../services/usersApi'
import type { FullLaptopDetailResponse, RankedLaptop } from '../types/api'

const SAMPLE_DETAIL: FullLaptopDetailResponse = {
  id: 'lap-uuid-1',
  canonical_id: 'laptop_hp_victus_15_fa2035nia_8gb_512gb',
  mpn: 'C7VS0EA',
  brand: 'HP',
  laptop_family: 'Victus',
  laptop_model: 'Victus 15-fa2035nia',
  title: 'HP Victus 15-fa2035nia Gaming Laptop',
  thumbnail_url: 'https://example.com/victus.jpg',
  base_color: 'Silver',
  color: 'Mica Silver',
  form_factor: 'Clamshell',
  market_positioning: 'Gaming',
  release_year: 2025,
  warranty: '1 Year',
  warranty_years: 1,
  min_price_egp: 46000,
  max_price_egp: 48000,
  cheapest_store: 'elbadr',
  cheapest_offer_url: 'https://elbadrgroupeg.store/hp-victus',
  price_spread_egp: 2000,
  stores_count: 2,
  in_stock: true,
  available_stores: ['elbadr', 'compumarts'],
  prices_by_store: { elbadr: 46000, compumarts: 48000 },
  urls_by_store: { elbadr: 'https://elbadrgroupeg.store/hp-victus' },
  offers: [],
  cpu: {
    manufacturer: 'Intel',
    line: 'Core i5',
    model: 'Core i5-13420H',
    series: '13th Gen',
    full_name: 'Intel Core i5-13420H',
    cores: 8,
    threads: 12,
    clock_base_ghz: 2.1,
    clock_boost_ghz: 4.6,
    cache_mb: 12,
    base_power_w: 45,
    npu_tops: undefined,
    microarchitecture: 'Raptor Lake-H',
  },
  gpu: {
    manufacturer: 'NVIDIA',
    model: 'GeForce RTX 3050',
    variant: 'Laptop GPU',
    vram_gb: 6,
    vram_type: 'GDDR6',
    tdp_w: 75,
    integrated: false,
  },
  memory: {
    capacity_gb: 8,
    memory_type: 'DDR4',
    speed_mhz: 3200,
    slot_count: 1,
    max_supported_gb: 16,
    is_soldered: false,
    channels: 'Single',
  },
  storage: {
    capacity_gb: 512,
    storage_type: 'SSD',
    interface: 'PCIe 4.0 NVMe',
    slot_count: 1,
  },
  display: {
    size_inches: 15.6,
    resolution: '1920x1080',
    width: 1920,
    height: 1080,
    panel_type: 'IPS',
    refresh_rate_hz: 144,
    aspect_ratio: '16:9',
    brightness_nits: 300,
    color_gamut: '62.5% sRGB',
    touchscreen: false,
    hdr: false,
  },
  power_battery: {
    battery_capacity_wh: 52.5,
    battery_cells: 3,
    power_adapter_w: 120,
    fast_charging: true,
    usb_c_pd_charging: false,
  },
  physical: {
    weight_kg: 2.29,
    width_mm: 357.9,
    depth_mm: 255.0,
    height_mm: 23.5,
  },
  build_security: {
    has_backlit_keyboard: true,
    keyboard_backlight_type: 'Backlit',
    has_fingerprint: false,
    has_copilot_key: false,
    security_features: ['Firmware TPM'],
  },
  audio_webcam: {
    speaker_count: 2,
    audio_system: 'DTS:X Ultra',
    webcam_resolution: '720p',
    has_ir_camera: false,
    has_privacy_shutter: false,
  },
  connectivity_os: {
    wifi: 'Wi-Fi 6',
    bluetooth: 'Bluetooth 5.4',
    has_ethernet: true,
    ethernet_speed: '1 Gbps',
    has_card_reader: false,
    operating_system: 'FreeDOS',
    ports: ['2x USB-A', '1x HDMI 2.1'],
  },
  metrics: {
    cpu_score: 72,
    gpu_score: 64,
    power_therm_score: 70,
    display_score: 66,
    mobility_score: 58,
    longevity_score: 61,
    ergonomics_score: 68,
    connectivity_score: 65,
    community_nlp_score: 75,
    value_score: 74,
    effective_price_egp: 46000,
  },
  has_reviews: false,
  reviews_evidence_count: 0,
  pros_en: ['Good 144Hz screen'],
  pros_ar: ['شاشة 144 هرتز جيدة'],
  cons_en: ['Only 1 RAM slot populated'],
  cons_ar: ['منفذ رام واحد'],
  why_recommended_en: ['Balanced gaming value'],
  why_recommended_ar: ['قيمة جيدة للألعاب'],
  admin_overridden_fields: ['cpu_cores'],
}

const SAMPLE_RANKED: RankedLaptop = {
  rank: 1,
  canonical_id: SAMPLE_DETAIL.canonical_id,
  brand: 'HP',
  laptop_family: 'Victus',
  laptop_model: 'Victus 15-fa2035nia',
  title: SAMPLE_DETAIL.title,
  thumbnail_url: SAMPLE_DETAIL.thumbnail_url,
  topsis_match_score: 84.5,
  effective_price_egp: 46000,
  cheapest_store: 'elbadr',
  cheapest_offer_url: 'https://elbadrgroupeg.store/hp-victus',
  available_stores: ['elbadr'],
  prices_by_store: { elbadr: 46000 },
  urls_by_store: { elbadr: 'https://elbadrgroupeg.store/hp-victus' },
  offers: [],
  why_recommended_en: ['Balanced gaming value'],
  why_recommended_ar: ['قيمة جيدة للألعاب'],
  pros_en: [],
  pros_ar: [],
  cons_en: [],
  cons_ar: [],
  reviews_evidence_count: 0,
  aspect_scores: {
    thermals_score: 75,
    acoustics_score: 75,
    build_and_hinges_score: 75,
    keyboard_and_trackpad_score: 75,
    real_battery_and_reliability_score: 75,
  },
  topsis_inputs: {
    cpu_score: 72,
    gpu_score: 64,
    power_therm_score: 70,
    display_score: 66,
    mobility_score: 58,
    longevity_score: 61,
    ergonomics_score: 68,
    connectivity_score: 65,
    community_nlp_score: 75,
    effective_price_egp: 46000,
    value_score: 74,
    in_stock_active: true,
  },
}

describe('Admin Laptop Spec & Price Editor', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    clearTokens()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    clearTokens()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('sends PATCH with Bearer auth and Idempotency-Key, and parses validation errors cleanly', async () => {
    storeTokens('admin-jwt')
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            canonical_id: SAMPLE_DETAIL.canonical_id,
            updated_fields: ['ram_slot_count'],
            admin_overridden_fields: ['cpu_cores', 'ram_slot_count'],
            metrics_before: { upgradeability_score: 60 },
            metrics_after: { upgradeability_score: 82 },
            metrics_delta: { upgradeability_score: 22 },
            laptop: SAMPLE_DETAIL,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: [{ msg: 'Invalid cores' }] }), { status: 422 }),
      )
      .mockResolvedValueOnce(new Response('bad gateway', { status: 502 }))

    const res = await updateAdminLaptopSpecs(SAMPLE_DETAIL.canonical_id, { ram_slot_count: 2 })
    expect(res.metrics_delta.upgradeability_score).toBe(22)

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toContain(`/api/v1/admin/laptops/${SAMPLE_DETAIL.canonical_id}`)
    expect(init.method).toBe('PATCH')
    const headers = new Headers(init.headers)
    expect(headers.get('Authorization')).toBe('Bearer admin-jwt')
    expect(headers.get('Idempotency-Key')).toBeTruthy()

    await expect(updateAdminLaptopSpecs(SAMPLE_DETAIL.canonical_id, { cpu_cores: 0 })).rejects.toThrow(
      'Invalid cores',
    )
    await expect(updateAdminLaptopSpecs(SAMPLE_DETAIL.canonical_id, { cpu_cores: 8 })).rejects.toThrow(
      'Request failed (502)',
    )
  })

  it('renders Edit Specs button on LaptopCard only for admin users and opens editor without selecting card', () => {
    const onSelect = vi.fn()
    const onEditSpecs = vi.fn()

    const { rerender } = render(
      <UserSessionProvider>
        <LaptopCard
          laptop={SAMPLE_RANKED}
          lang="en"
          onSelect={onSelect}
          isAdmin={false}
          onEditSpecs={onEditSpecs}
        />
      </UserSessionProvider>,
    )
    expect(screen.queryByRole('button', { name: /Edit specs/i })).toBeNull()

    rerender(
      <UserSessionProvider>
        <LaptopCard
          laptop={SAMPLE_RANKED}
          lang="en"
          onSelect={onSelect}
          isAdmin
          onEditSpecs={onEditSpecs}
        />
      </UserSessionProvider>,
    )

    const editBtn = screen.getByRole('button', { name: /Edit specs for Victus 15-fa2035nia/i })
    fireEvent.click(editBtn)
    expect(onEditSpecs).toHaveBeenCalledWith(SAMPLE_DETAIL.canonical_id)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('loads detail, keeps canonical_id read-only, validates edits, submits dirty-only PATCH, and displays TOPSIS deltas', async () => {
    storeTokens('admin-jwt')
    const updatedDetail: FullLaptopDetailResponse = {
      ...SAMPLE_DETAIL,
      min_price_egp: 39000,
      memory: { ...SAMPLE_DETAIL.memory, slot_count: 2, max_supported_gb: 64 },
      admin_overridden_fields: ['min_price_egp', 'ram_max_supported_gb', 'ram_slot_count'],
    }

    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify(SAMPLE_DETAIL), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            canonical_id: SAMPLE_DETAIL.canonical_id,
            updated_fields: ['min_price_egp', 'ram_slot_count'],
            admin_overridden_fields: ['min_price_egp', 'ram_slot_count'],
            metrics_before: { cpu_score: 72, upgradeability_score: 61, value_score: 74 },
            metrics_after: { cpu_score: 72, upgradeability_score: 84, value_score: 83 },
            metrics_delta: { cpu_score: 0, upgradeability_score: 23, value_score: 9 },
            laptop: updatedDetail,
          }),
          { status: 200 },
        ),
      )

    const onClose = vi.fn()
    const onSaved = vi.fn()

    render(
      <AdminEditLaptopModal
        canonicalId={SAMPLE_DETAIL.canonical_id}
        lang="en"
        onClose={onClose}
        onSaved={onSaved}
      />,
    )

    // Canonical ID is displayed as read-only and never editable
    expect(await screen.findByText('READ-ONLY ID')).toBeInTheDocument()
    expect(screen.getByText(SAMPLE_DETAIL.canonical_id)).toBeInTheDocument()

    // Modify price in Pricing & Stock section
    const minPriceInput = await screen.findByLabelText(/Min Price \(EGP\)/i)
    fireEvent.change(minPriceInput, { target: { value: '0' } })
    expect(screen.getByText(/Minimum value is 1/i)).toBeInTheDocument()

    fireEvent.change(minPriceInput, { target: { value: '39000' } })

    // Switch to Processor section to verify locked field badge + unlock toggle
    fireEvent.click(screen.getAllByRole('button', { name: /Processor \(CPU\)/i })[0])
    fireEvent.click(screen.getByRole('button', { name: /Locked/i }))

    // Switch to Memory section and update RAM slots
    fireEvent.click(screen.getAllByRole('button', { name: /Memory \(RAM\)/i })[0])
    const ramSlotsInput = screen.getByLabelText(/RAM Slots/i)
    fireEvent.change(ramSlotsInput, { target: { value: '2' } })

    // Confirm unsaved-changes guard triggers on Close, then Keep Editing
    fireEvent.click(screen.getAllByRole('button', { name: /^Close$/i })[0])
    expect(screen.getByText(/unsaved changes/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Keep editing/i }))

    // Submit save
    const saveBtn = screen.getByRole('button', { name: /Save & Recalculate TOPSIS/i })
    expect(saveBtn).not.toBeDisabled()
    fireEvent.submit(saveBtn.closest('form')!)

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1))

    // Verify PATCH payload contains ONLY dirty fields + unlock_fields (never canonical_id)
    const patchCall = fetchMock.mock.calls[1]
    const sentBody = JSON.parse(String(patchCall[1].body))
    expect(sentBody).toEqual({
      min_price_egp: 39000,
      ram_slot_count: 2,
      unlock_fields: ['cpu_cores'],
    })
    expect(sentBody.canonical_id).toBeUndefined()

    // TOPSIS before -> after impact banner renders
    expect(await screen.findByText(/\+23\.0/i)).toBeInTheDocument()
    expect(screen.getByText(/\+9\.0/i)).toBeInTheDocument()
  })

  it('validates integer, required text, max>=min price bounds and builds boolean/csv/null patch payloads', () => {
    const initial = detailToFormValues(SAMPLE_DETAIL)
    const badValues = {
      ...initial,
      cpu_cores: '4.5',
      ram_capacity_gb: '1024',
      brand: '   ',
      min_price_egp: '50000',
      max_price_egp: '45000',
    }
    const errs = validateAdminForm(
      badValues,
      ['cpu_cores', 'ram_capacity_gb', 'brand', 'min_price_egp', 'max_price_egp'],
      false,
    )
    expect(errs.cpu_cores).toMatch(/whole integer/i)
    expect(errs.ram_capacity_gb).toMatch(/Maximum value is 512/i)
    expect(errs.brand).toMatch(/Cannot be empty/i)
    expect(errs.max_price_egp).toMatch(/greater than or equal/i)

    const updated = {
      ...initial,
      in_stock: false,
      mpn: '   ',
      ports: '1x HDMI 2.1, 2x USB-A, ',
      min_price_egp: '42000',
    }
    const patch = buildAdminPatchPayload(updated, initial, [])
    expect(patch).toEqual({
      in_stock: false,
      mpn: null,
      ports: ['1x HDMI 2.1', '2x USB-A'],
      min_price_egp: 42000,
    })
  })
})
