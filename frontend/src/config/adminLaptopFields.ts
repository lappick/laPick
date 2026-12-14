import type { AdminLaptopUpdatePayload } from '../services/adminLaptopApi'
import type { FullLaptopDetailResponse } from '../types/api'

export type AdminLaptopSectionId =
  | 'pricing'
  | 'identity'
  | 'cpu'
  | 'gpu'
  | 'memory'
  | 'storage'
  | 'display'
  | 'power'
  | 'physical'
  | 'build'
  | 'audio'
  | 'connectivity'

export type AdminEditableFieldKey = Exclude<keyof AdminLaptopUpdatePayload, 'unlock_fields'>

export type FieldKind = 'text' | 'number' | 'boolean' | 'csv'

export interface AdminFieldDef {
  key: AdminEditableFieldKey
  section: AdminLaptopSectionId
  kind: FieldKind
  labelEn: string
  labelAr: string
  nullable?: boolean
  required?: boolean
  min?: number
  max?: number
  step?: string
  integer?: boolean
  placeholder?: string
  dir?: 'ltr' | 'rtl' | 'auto'
}

export interface AdminSectionDef {
  id: AdminLaptopSectionId
  labelEn: string
  labelAr: string
}

export const ADMIN_SECTIONS: AdminSectionDef[] = [
  { id: 'pricing', labelEn: 'Pricing & Stock', labelAr: 'السعر والتوفر' },
  { id: 'identity', labelEn: 'Identity', labelAr: 'الهوية والموديل' },
  { id: 'cpu', labelEn: 'Processor (CPU)', labelAr: 'المعالج' },
  { id: 'gpu', labelEn: 'Graphics (GPU)', labelAr: 'كارت الشاشة' },
  { id: 'memory', labelEn: 'Memory (RAM)', labelAr: 'الذاكرة العشوائية' },
  { id: 'storage', labelEn: 'Storage (SSD)', labelAr: 'التخزين' },
  { id: 'display', labelEn: 'Display', labelAr: 'الشاشة' },
  { id: 'power', labelEn: 'Power & Battery', labelAr: 'البطارية والشاحن' },
  { id: 'physical', labelEn: 'Physical', labelAr: 'الأبعاد والوزن' },
  { id: 'build', labelEn: 'Build & Security', labelAr: 'التصميم والأمان' },
  { id: 'audio', labelEn: 'Audio & Webcam', labelAr: 'الصوت والكاميرا' },
  { id: 'connectivity', labelEn: 'Connectivity & OS', labelAr: 'المنافذ والنظام' },
]

export const ADMIN_FIELD_DEFS: AdminFieldDef[] = [
  // Pricing & Stock
  { key: 'min_price_egp', section: 'pricing', kind: 'number', labelEn: 'Min Price (EGP)', labelAr: 'أقل سعر (ج.م)', required: true, min: 1, max: 2000000, step: '1', dir: 'ltr' },
  { key: 'max_price_egp', section: 'pricing', kind: 'number', labelEn: 'Max Price (EGP)', labelAr: 'أعلى سعر (ج.م)', nullable: true, min: 1, max: 2000000, step: '1', dir: 'ltr' },
  { key: 'cheapest_store', section: 'pricing', kind: 'text', labelEn: 'Cheapest Store', labelAr: 'أرخص متجر', required: true, dir: 'ltr' },
  { key: 'in_stock', section: 'pricing', kind: 'boolean', labelEn: 'In Stock', labelAr: 'متوفر في المخزون' },

  // Identity
  { key: 'brand', section: 'identity', kind: 'text', labelEn: 'Brand', labelAr: 'الشركة المصنعة', required: true },
  { key: 'laptop_family', section: 'identity', kind: 'text', labelEn: 'Laptop Family', labelAr: 'السلسلة', nullable: true },
  { key: 'laptop_model', section: 'identity', kind: 'text', labelEn: 'Laptop Model', labelAr: 'الموديل', required: true },
  { key: 'title', section: 'identity', kind: 'text', labelEn: 'Display Title', labelAr: 'العنوان الكامل', required: true },
  { key: 'mpn', section: 'identity', kind: 'text', labelEn: 'Manufacturer Part No. (MPN)', labelAr: 'رقم القطعة (MPN)', nullable: true, dir: 'ltr' },
  { key: 'thumbnail_url', section: 'identity', kind: 'text', labelEn: 'Thumbnail URL', labelAr: 'رابط الصورة', nullable: true, dir: 'ltr' },
  { key: 'color', section: 'identity', kind: 'text', labelEn: 'Color', labelAr: 'اللون', nullable: true },
  { key: 'base_color', section: 'identity', kind: 'text', labelEn: 'Base Color', labelAr: 'اللون الأساسي', nullable: true },
  { key: 'form_factor', section: 'identity', kind: 'text', labelEn: 'Form Factor', labelAr: 'نوع الهيكل', required: true },
  { key: 'market_positioning', section: 'identity', kind: 'text', labelEn: 'Market Positioning', labelAr: 'الفئة السوقية', nullable: true },
  { key: 'release_year', section: 'identity', kind: 'number', labelEn: 'Release Year', labelAr: 'سنة الإصدار', nullable: true, integer: true, min: 2015, max: 2035, dir: 'ltr' },
  { key: 'warranty', section: 'identity', kind: 'text', labelEn: 'Warranty Text', labelAr: 'الضمان', nullable: true },
  { key: 'warranty_years', section: 'identity', kind: 'number', labelEn: 'Warranty Years', labelAr: 'سنوات الضمان', nullable: true, integer: true, min: 0, max: 10, dir: 'ltr' },
  { key: 'is_bundle', section: 'identity', kind: 'boolean', labelEn: 'Bundle Offer', labelAr: 'عرض باقة' },

  // CPU
  { key: 'cpu_manufacturer', section: 'cpu', kind: 'text', labelEn: 'CPU Manufacturer', labelAr: 'مصنع المعالج', required: true },
  { key: 'cpu_line', section: 'cpu', kind: 'text', labelEn: 'CPU Line', labelAr: 'فئة المعالج', nullable: true },
  { key: 'cpu_model', section: 'cpu', kind: 'text', labelEn: 'CPU Model', labelAr: 'موديل المعالج', required: true, dir: 'ltr' },
  { key: 'cpu_series', section: 'cpu', kind: 'text', labelEn: 'CPU Series / Gen', labelAr: 'الجيل', nullable: true },
  { key: 'cpu_full_name', section: 'cpu', kind: 'text', labelEn: 'CPU Full Name', labelAr: 'الاسم الكامل للمعالج', nullable: true, dir: 'ltr' },
  { key: 'cpu_cores', section: 'cpu', kind: 'number', labelEn: 'CPU Cores', labelAr: 'عدد الأنوية', required: true, integer: true, min: 1, max: 128, dir: 'ltr' },
  { key: 'cpu_threads', section: 'cpu', kind: 'number', labelEn: 'CPU Threads', labelAr: 'عدد المسارات', required: true, integer: true, min: 1, max: 256, dir: 'ltr' },
  { key: 'cpu_base_clock_ghz', section: 'cpu', kind: 'number', labelEn: 'Base Clock (GHz)', labelAr: 'التردد الأساسي (GHz)', nullable: true, min: 0.1, max: 10, step: '0.1', dir: 'ltr' },
  { key: 'cpu_boost_clock_ghz', section: 'cpu', kind: 'number', labelEn: 'Boost Clock (GHz)', labelAr: 'أقصى تردد (GHz)', nullable: true, min: 0.1, max: 10, step: '0.1', dir: 'ltr' },
  { key: 'cpu_cache_mb', section: 'cpu', kind: 'number', labelEn: 'L3 Cache (MB)', labelAr: 'الكاش (MB)', nullable: true, integer: true, min: 0, max: 512, dir: 'ltr' },
  { key: 'cpu_base_power_w', section: 'cpu', kind: 'number', labelEn: 'Base Power (W)', labelAr: 'الطاقة الأساسية (W)', nullable: true, integer: true, min: 1, max: 300, dir: 'ltr' },
  { key: 'cpu_npu_tops', section: 'cpu', kind: 'number', labelEn: 'NPU TOPS', labelAr: 'قوة NPU (TOPS)', nullable: true, min: 0, max: 500, step: '0.1', dir: 'ltr' },
  { key: 'cpu_microarchitecture', section: 'cpu', kind: 'text', labelEn: 'Microarchitecture', labelAr: 'المعمارية', nullable: true },

  // GPU
  { key: 'gpu_manufacturer', section: 'gpu', kind: 'text', labelEn: 'GPU Manufacturer', labelAr: 'مصنع الجرافيك', required: true },
  { key: 'gpu_model', section: 'gpu', kind: 'text', labelEn: 'GPU Model', labelAr: 'موديل الجرافيك', required: true, dir: 'ltr' },
  { key: 'gpu_variant', section: 'gpu', kind: 'text', labelEn: 'GPU Variant', labelAr: 'النسخة', nullable: true },
  { key: 'gpu_vram_gb', section: 'gpu', kind: 'number', labelEn: 'VRAM (GB)', labelAr: 'ذاكرة الجرافيك (GB)', nullable: true, integer: true, min: 0, max: 128, dir: 'ltr' },
  { key: 'gpu_vram_type', section: 'gpu', kind: 'text', labelEn: 'VRAM Type', labelAr: 'نوع VRAM', nullable: true, dir: 'ltr' },
  { key: 'gpu_tdp_w', section: 'gpu', kind: 'number', labelEn: 'GPU TGP (W)', labelAr: 'طاقة الجرافيك TGP (W)', nullable: true, integer: true, min: 0, max: 300, dir: 'ltr' },
  { key: 'gpu_integrated', section: 'gpu', kind: 'boolean', labelEn: 'Integrated GPU', labelAr: 'كارت شاشة مدمج' },
  { key: 'gpu_ai_tops', section: 'gpu', kind: 'number', labelEn: 'GPU AI TOPS', labelAr: 'ذكاء الجرافيك (TOPS)', nullable: true, integer: true, min: 0, max: 5000, dir: 'ltr' },
  { key: 'gpu_igpu_model', section: 'gpu', kind: 'text', labelEn: 'Secondary iGPU Model', labelAr: 'موديل iGPU المرافق', nullable: true },

  // Memory
  { key: 'ram_capacity_gb', section: 'memory', kind: 'number', labelEn: 'RAM Capacity (GB)', labelAr: 'حجم الرام (GB)', required: true, integer: true, min: 1, max: 512, dir: 'ltr' },
  { key: 'ram_type', section: 'memory', kind: 'text', labelEn: 'RAM Type', labelAr: 'نوع الرام', required: true, dir: 'ltr' },
  { key: 'ram_speed_mhz', section: 'memory', kind: 'number', labelEn: 'RAM Speed (MT/s)', labelAr: 'سرعة الرام (MT/s)', nullable: true, integer: true, min: 800, max: 16000, dir: 'ltr' },
  { key: 'ram_slot_count', section: 'memory', kind: 'number', labelEn: 'RAM Slots', labelAr: 'عدد منافذ الرام', nullable: true, integer: true, min: 0, max: 8, dir: 'ltr' },
  { key: 'ram_max_supported_gb', section: 'memory', kind: 'number', labelEn: 'Max Supported RAM (GB)', labelAr: 'أقصى دعم للرام (GB)', nullable: true, integer: true, min: 1, max: 1024, dir: 'ltr' },
  { key: 'ram_channels', section: 'memory', kind: 'text', labelEn: 'RAM Channels', labelAr: 'قنوات الرام', nullable: true },
  { key: 'ram_is_soldered', section: 'memory', kind: 'boolean', labelEn: 'Soldered RAM (Non-replaceable)', labelAr: 'رام ملحومة (غير قابلة للتغيير)' },

  // Storage
  { key: 'storage_capacity_gb', section: 'storage', kind: 'number', labelEn: 'Storage Capacity (GB)', labelAr: 'مساحة التخزين (GB)', required: true, integer: true, min: 16, max: 32768, dir: 'ltr' },
  { key: 'storage_type', section: 'storage', kind: 'text', labelEn: 'Storage Type', labelAr: 'نوع التخزين', required: true },
  { key: 'storage_interface', section: 'storage', kind: 'text', labelEn: 'Storage Interface', labelAr: 'واجهة التخزين', nullable: true, dir: 'ltr' },
  { key: 'storage_slot_count', section: 'storage', kind: 'number', labelEn: 'M.2 / Storage Slots', labelAr: 'عدد منافذ التخزين', nullable: true, integer: true, min: 0, max: 8, dir: 'ltr' },

  // Display
  { key: 'display_size_inches', section: 'display', kind: 'number', labelEn: 'Screen Size (inches)', labelAr: 'حجم الشاشة (بوصة)', required: true, min: 8, max: 24, step: '0.1', dir: 'ltr' },
  { key: 'display_resolution', section: 'display', kind: 'text', labelEn: 'Resolution Label', labelAr: 'الدقة', required: true, dir: 'ltr' },
  { key: 'display_width', section: 'display', kind: 'number', labelEn: 'Width (px)', labelAr: 'العرض (بكسل)', required: true, integer: true, min: 640, max: 16384, dir: 'ltr' },
  { key: 'display_height', section: 'display', kind: 'number', labelEn: 'Height (px)', labelAr: 'الارتفاع (بكسل)', required: true, integer: true, min: 480, max: 16384, dir: 'ltr' },
  { key: 'display_panel_type', section: 'display', kind: 'text', labelEn: 'Panel Type', labelAr: 'نوع اللوحة', nullable: true },
  { key: 'display_refresh_rate_hz', section: 'display', kind: 'number', labelEn: 'Refresh Rate (Hz)', labelAr: 'معدل التحديث (Hz)', required: true, integer: true, min: 30, max: 600, dir: 'ltr' },
  { key: 'display_aspect_ratio', section: 'display', kind: 'text', labelEn: 'Aspect Ratio', labelAr: 'نسبة العرض', nullable: true, dir: 'ltr' },
  { key: 'display_brightness_nits', section: 'display', kind: 'number', labelEn: 'Brightness (nits)', labelAr: 'السطوع (nits)', nullable: true, integer: true, min: 50, max: 3000, dir: 'ltr' },
  { key: 'display_color_gamut', section: 'display', kind: 'text', labelEn: 'Color Gamut', labelAr: 'نطاق الألوان', nullable: true },
  { key: 'display_touchscreen', section: 'display', kind: 'boolean', labelEn: 'Touchscreen', labelAr: 'شاشة لمس' },
  { key: 'display_hdr', section: 'display', kind: 'boolean', labelEn: 'HDR Support', labelAr: 'دعم HDR' },

  // Power & Battery
  { key: 'battery_capacity_wh', section: 'power', kind: 'number', labelEn: 'Battery Capacity (Wh)', labelAr: 'سعة البطارية (Wh)', nullable: true, min: 1, max: 200, step: '0.1', dir: 'ltr' },
  { key: 'battery_cells', section: 'power', kind: 'number', labelEn: 'Battery Cells', labelAr: 'خلايا البطارية', nullable: true, integer: true, min: 1, max: 12, dir: 'ltr' },
  { key: 'power_adapter_w', section: 'power', kind: 'number', labelEn: 'Power Adapter (W)', labelAr: 'قدرة الشاحن (W)', nullable: true, min: 1, max: 500, step: '1', dir: 'ltr' },
  { key: 'fast_charging', section: 'power', kind: 'boolean', labelEn: 'Fast Charging', labelAr: 'شحن سريع' },
  { key: 'usb_c_pd_charging', section: 'power', kind: 'boolean', labelEn: 'USB-C PD Charging', labelAr: 'شحن USB-C PD' },

  // Physical
  { key: 'weight_kg', section: 'physical', kind: 'number', labelEn: 'Weight (kg)', labelAr: 'الوزن (كجم)', nullable: true, min: 0.2, max: 10, step: '0.01', dir: 'ltr' },
  { key: 'width_mm', section: 'physical', kind: 'number', labelEn: 'Width (mm)', labelAr: 'العرض (مم)', nullable: true, min: 50, max: 1000, step: '0.1', dir: 'ltr' },
  { key: 'depth_mm', section: 'physical', kind: 'number', labelEn: 'Depth (mm)', labelAr: 'العمق (مم)', nullable: true, min: 50, max: 1000, step: '0.1', dir: 'ltr' },
  { key: 'height_mm', section: 'physical', kind: 'number', labelEn: 'Thickness / Height (mm)', labelAr: 'السُمك (مم)', nullable: true, min: 1, max: 200, step: '0.1', dir: 'ltr' },

  // Build & Security
  { key: 'has_backlit_keyboard', section: 'build', kind: 'boolean', labelEn: 'Backlit Keyboard', labelAr: 'كيبورد مضيء' },
  { key: 'keyboard_backlight_type', section: 'build', kind: 'text', labelEn: 'Backlight Type', labelAr: 'نوع الإضاءة', nullable: true },
  { key: 'has_fingerprint', section: 'build', kind: 'boolean', labelEn: 'Fingerprint Reader', labelAr: 'بصمة إصبع' },
  { key: 'has_copilot_key', section: 'build', kind: 'boolean', labelEn: 'Copilot Key', labelAr: 'مفتاح Copilot' },
  { key: 'security_features', section: 'build', kind: 'csv', labelEn: 'Security Features (comma-separated)', labelAr: 'مزايا الأمان (مفصولة بفاصلة)', nullable: true },

  // Audio & Webcam
  { key: 'speaker_count', section: 'audio', kind: 'number', labelEn: 'Speaker Count', labelAr: 'عدد السماعات', required: true, integer: true, min: 0, max: 16, dir: 'ltr' },
  { key: 'audio_system', section: 'audio', kind: 'text', labelEn: 'Audio System', labelAr: 'نظام الصوت', nullable: true },
  { key: 'webcam_resolution', section: 'audio', kind: 'text', labelEn: 'Webcam Resolution', labelAr: 'دقة الكاميرا', nullable: true, dir: 'ltr' },
  { key: 'has_ir_camera', section: 'audio', kind: 'boolean', labelEn: 'IR Windows Hello Camera', labelAr: 'كاميرا IR' },
  { key: 'has_privacy_shutter', section: 'audio', kind: 'boolean', labelEn: 'Privacy Shutter', labelAr: 'غالق خصوصية الكاميرا' },

  // Connectivity & OS
  { key: 'wifi', section: 'connectivity', kind: 'text', labelEn: 'Wi-Fi', labelAr: 'واي فاي', nullable: true, dir: 'ltr' },
  { key: 'bluetooth', section: 'connectivity', kind: 'text', labelEn: 'Bluetooth', labelAr: 'بلوتوث', nullable: true, dir: 'ltr' },
  { key: 'has_ethernet', section: 'connectivity', kind: 'boolean', labelEn: 'Ethernet (RJ-45)', labelAr: 'منفذ إيثرنت' },
  { key: 'ethernet_speed', section: 'connectivity', kind: 'text', labelEn: 'Ethernet Speed', labelAr: 'سرعة الإيثرنت', nullable: true, dir: 'ltr' },
  { key: 'has_card_reader', section: 'connectivity', kind: 'boolean', labelEn: 'Card Reader', labelAr: 'قارئ كروت' },
  { key: 'operating_system', section: 'connectivity', kind: 'text', labelEn: 'Operating System', labelAr: 'نظام التشغيل', nullable: true },
  { key: 'ports', section: 'connectivity', kind: 'csv', labelEn: 'Ports (comma-separated)', labelAr: 'المنافذ (مفصولة بفاصلة)', nullable: true },
]

export type AdminFormValues = Record<AdminEditableFieldKey, string | boolean>

const str = (val: unknown): string => (val == null ? '' : String(val))
const numStr = (val: unknown): string => (val == null ? '' : String(val))
const csvStr = (arr: string[] | undefined): string => (arr && arr.length > 0 ? arr.join(', ') : '')

export function detailToFormValues(detail: FullLaptopDetailResponse): AdminFormValues {
  return {
    min_price_egp: numStr(detail.min_price_egp),
    max_price_egp: numStr(detail.max_price_egp),
    cheapest_store: str(detail.cheapest_store),
    in_stock: Boolean(detail.in_stock),

    brand: str(detail.brand),
    laptop_family: str(detail.laptop_family),
    laptop_model: str(detail.laptop_model),
    title: str(detail.title),
    mpn: str(detail.mpn),
    thumbnail_url: str(detail.thumbnail_url),
    color: str(detail.color),
    base_color: str(detail.base_color),
    form_factor: str(detail.form_factor),
    market_positioning: str(detail.market_positioning),
    release_year: numStr(detail.release_year),
    warranty: str(detail.warranty),
    warranty_years: numStr(detail.warranty_years),
    is_bundle: Boolean((detail as { is_bundle?: boolean }).is_bundle),

    cpu_manufacturer: str(detail.cpu.manufacturer),
    cpu_line: str(detail.cpu.line),
    cpu_model: str(detail.cpu.model),
    cpu_series: str(detail.cpu.series),
    cpu_full_name: str(detail.cpu.full_name),
    cpu_cores: numStr(detail.cpu.cores),
    cpu_threads: numStr(detail.cpu.threads),
    cpu_base_clock_ghz: numStr(detail.cpu.clock_base_ghz),
    cpu_boost_clock_ghz: numStr(detail.cpu.clock_boost_ghz),
    cpu_cache_mb: numStr(detail.cpu.cache_mb),
    cpu_base_power_w: numStr(detail.cpu.base_power_w),
    cpu_npu_tops: numStr(detail.cpu.npu_tops),
    cpu_microarchitecture: str(detail.cpu.microarchitecture),

    gpu_manufacturer: str(detail.gpu.manufacturer),
    gpu_model: str(detail.gpu.model),
    gpu_variant: str(detail.gpu.variant),
    gpu_vram_gb: numStr(detail.gpu.vram_gb),
    gpu_vram_type: str(detail.gpu.vram_type),
    gpu_tdp_w: numStr(detail.gpu.tdp_w),
    gpu_integrated: Boolean(detail.gpu.integrated),
    gpu_ai_tops: numStr(detail.gpu.ai_tops),
    gpu_igpu_model: str(detail.gpu.igpu_model),

    ram_capacity_gb: numStr(detail.memory.capacity_gb),
    ram_type: str(detail.memory.memory_type),
    ram_speed_mhz: numStr(detail.memory.speed_mhz),
    ram_slot_count: numStr(detail.memory.slot_count),
    ram_max_supported_gb: numStr(detail.memory.max_supported_gb),
    ram_channels: str(detail.memory.channels),
    ram_is_soldered: Boolean(detail.memory.is_soldered),

    storage_capacity_gb: numStr(detail.storage.capacity_gb),
    storage_type: str(detail.storage.storage_type),
    storage_interface: str(detail.storage.interface),
    storage_slot_count: numStr(detail.storage.slot_count),

    display_size_inches: numStr(detail.display.size_inches),
    display_resolution: str(detail.display.resolution),
    display_width: numStr(detail.display.width),
    display_height: numStr(detail.display.height),
    display_panel_type: str(detail.display.panel_type),
    display_refresh_rate_hz: numStr(detail.display.refresh_rate_hz),
    display_aspect_ratio: str(detail.display.aspect_ratio),
    display_brightness_nits: numStr(detail.display.brightness_nits),
    display_color_gamut: str(detail.display.color_gamut),
    display_touchscreen: Boolean(detail.display.touchscreen),
    display_hdr: Boolean(detail.display.hdr),

    battery_capacity_wh: numStr(detail.power_battery.battery_capacity_wh),
    battery_cells: numStr(detail.power_battery.battery_cells),
    power_adapter_w: numStr(detail.power_battery.power_adapter_w),
    fast_charging: Boolean(detail.power_battery.fast_charging),
    usb_c_pd_charging: Boolean(detail.power_battery.usb_c_pd_charging),

    weight_kg: numStr(detail.physical.weight_kg),
    width_mm: numStr(detail.physical.width_mm),
    depth_mm: numStr(detail.physical.depth_mm),
    height_mm: numStr(detail.physical.height_mm),

    has_backlit_keyboard: Boolean(detail.build_security.has_backlit_keyboard),
    keyboard_backlight_type: str(detail.build_security.keyboard_backlight_type),
    has_fingerprint: Boolean(detail.build_security.has_fingerprint),
    has_copilot_key: Boolean(detail.build_security.has_copilot_key),
    security_features: csvStr(detail.build_security.security_features),

    speaker_count: numStr(detail.audio_webcam.speaker_count),
    audio_system: str(detail.audio_webcam.audio_system),
    webcam_resolution: str(detail.audio_webcam.webcam_resolution),
    has_ir_camera: Boolean(detail.audio_webcam.has_ir_camera),
    has_privacy_shutter: Boolean(detail.audio_webcam.has_privacy_shutter),

    wifi: str(detail.connectivity_os.wifi),
    bluetooth: str(detail.connectivity_os.bluetooth),
    has_ethernet: Boolean(detail.connectivity_os.has_ethernet),
    ethernet_speed: str(detail.connectivity_os.ethernet_speed),
    has_card_reader: Boolean(detail.connectivity_os.has_card_reader),
    operating_system: str(detail.connectivity_os.operating_system),
    ports: csvStr(detail.connectivity_os.ports),
  }
}

export function validateAdminForm(
  values: AdminFormValues,
  dirtyKeys: AdminEditableFieldKey[],
  isAr: boolean,
): Partial<Record<AdminEditableFieldKey, string>> {
  const errors: Partial<Record<AdminEditableFieldKey, string>> = {}
  const dirtySet = new Set(dirtyKeys)

  for (const def of ADMIN_FIELD_DEFS) {
    if (!dirtySet.has(def.key)) continue
    const raw = values[def.key]

    if (def.kind === 'number') {
      const trimmed = String(raw).trim()
      if (!trimmed) {
        if (def.required || !def.nullable) {
          errors[def.key] = isAr ? 'هذا الحقل مطلوب' : 'This field is required'
        }
        continue
      }
      const parsed = Number(trimmed)
      if (!Number.isFinite(parsed)) {
        errors[def.key] = isAr ? 'أدخل رقماً صحيحاً' : 'Enter a valid number'
        continue
      }
      if (def.integer && !Number.isInteger(parsed)) {
        errors[def.key] = isAr ? 'يجب أن يكون رقماً صحيحاً بدون كسور' : 'Must be a whole integer'
        continue
      }
      if (def.min != null && parsed < def.min) {
        errors[def.key] = isAr ? `الحد الأدنى ${def.min}` : `Minimum value is ${def.min}`
        continue
      }
      if (def.max != null && parsed > def.max) {
        errors[def.key] = isAr ? `الحد الأقصى ${def.max}` : `Maximum value is ${def.max}`
      }
    } else if (def.kind === 'text' && def.required) {
      if (!String(raw).trim()) {
        errors[def.key] = isAr ? 'لا يمكن ترك هذا الحقل فارغاً' : 'Cannot be empty'
      }
    }
  }

  const minPriceRaw = String(values.min_price_egp ?? '').trim()
  const maxPriceRaw = String(values.max_price_egp ?? '').trim()
  if ((dirtySet.has('min_price_egp') || dirtySet.has('max_price_egp')) && minPriceRaw && maxPriceRaw) {
    const minP = Number(minPriceRaw)
    const maxP = Number(maxPriceRaw)
    if (Number.isFinite(minP) && Number.isFinite(maxP) && maxP < minP) {
      errors.max_price_egp = isAr
        ? 'يجب أن يكون أعلى سعر أكبر من أو يساوي أقل سعر'
        : 'Max price must be greater than or equal to min price'
    }
  }

  return errors
}

export function buildAdminPatchPayload(
  values: AdminFormValues,
  initial: AdminFormValues,
  unlockFields: string[],
): AdminLaptopUpdatePayload {
  const payload: Record<string, unknown> = {}

  for (const def of ADMIN_FIELD_DEFS) {
    const cur = values[def.key]
    const orig = initial[def.key]
    if (cur === orig) continue

    if (def.kind === 'boolean') {
      payload[def.key] = Boolean(cur)
    } else if (def.kind === 'number') {
      const trimmed = String(cur).trim()
      payload[def.key] = trimmed === '' ? null : Number(trimmed)
    } else if (def.kind === 'csv') {
      const items = String(cur)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      payload[def.key] = items
    } else {
      const trimmed = String(cur).trim()
      payload[def.key] = trimmed === '' && def.nullable ? null : trimmed
    }
  }

  if (unlockFields.length > 0) {
    payload.unlock_fields = unlockFields
  }

  return payload as AdminLaptopUpdatePayload
}

export const SCORE_DELTA_LABELS: Array<{ key: string; en: string; ar: string }> = [
  { key: 'cpu_score', en: 'CPU', ar: 'المعالج' },
  { key: 'gpu_score', en: 'GPU', ar: 'الجرافيك' },
  { key: 'display_score', en: 'Display', ar: 'الشاشة' },
  { key: 'upgradeability_score', en: 'Upgradeability', ar: 'الترقية' },
  { key: 'build_quality_score', en: 'Build', ar: 'البناء' },
  { key: 'battery_score', en: 'Battery', ar: 'البطارية' },
  { key: 'portability_score', en: 'Portability', ar: 'التنقل' },
  { key: 'ergonomics_score', en: 'Ergonomics', ar: 'الراحة' },
  { key: 'connectivity_score', en: 'Connectivity', ar: 'الاتصال' },
  { key: 'value_score', en: 'Value', ar: 'القيمة' },
]
