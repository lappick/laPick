import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Copy,
  Lock,
  LockOpen,
  RotateCcw,
  Save,
  Sparkles,
  X,
} from 'lucide-react'
import { fetchLaptopDetail } from '../services/api'
import {
  updateAdminLaptopSpecs,
  type AdminLaptopUpdateResponse,
} from '../services/adminLaptopApi'
import {
  ADMIN_FIELD_DEFS,
  ADMIN_SECTIONS,
  buildAdminPatchPayload,
  detailToFormValues,
  SCORE_DELTA_LABELS,
  validateAdminForm,
  type AdminEditableFieldKey,
  type AdminFormValues,
  type AdminLaptopSectionId,
} from '../config/adminLaptopFields'
import type { FullLaptopDetailResponse } from '../types/api'
import { useModalBehavior } from '../hooks/useModalBehavior'

interface AdminEditLaptopModalProps {
  canonicalId: string | null
  lang: 'ar' | 'en'
  onClose: () => void
  onSaved?: (response: AdminLaptopUpdateResponse) => void
}

export const AdminEditLaptopModal: React.FC<AdminEditLaptopModalProps> = ({
  canonicalId,
  lang,
  onClose,
  onSaved,
}) => {
  const isAr = lang === 'ar'
  const frameRef = useRef<HTMLDivElement | null>(null)

  const [activeSection, setActiveSection] = useState<AdminLaptopSectionId>('pricing')
  const [detail, setDetail] = useState<FullLaptopDetailResponse | null>(null)
  const [initialValues, setInitialValues] = useState<AdminFormValues | null>(null)
  const [values, setValues] = useState<AdminFormValues | null>(null)
  const [lockedFields, setLockedFields] = useState<string[]>([])
  const [unlockQueue, setUnlockQueue] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveResult, setSaveResult] = useState<AdminLaptopUpdateResponse | null>(null)
  const [copiedId, setCopiedId] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const dirtyKeys = useMemo<AdminEditableFieldKey[]>(() => {
    if (!values || !initialValues) return []
    return ADMIN_FIELD_DEFS.filter((def) => values[def.key] !== initialValues[def.key]).map(
      (def) => def.key,
    )
  }, [values, initialValues])

  const hasUnsavedChanges = dirtyKeys.length > 0 || unlockQueue.length > 0

  const handleRequestClose = () => {
    if (saving) return
    if (hasUnsavedChanges && !confirmDiscard) {
      setConfirmDiscard(true)
      return
    }
    setConfirmDiscard(false)
    onClose()
  }

  useModalBehavior({
    isOpen: Boolean(canonicalId),
    onClose: handleRequestClose,
    containerRef: frameRef,
  })

  const loadDetail = (id: string) => {
    setLoading(true)
    setLoadError(null)
    fetchLaptopDetail(id)
      .then((res) => {
        const hydrated = detailToFormValues(res)
        setDetail(res)
        setInitialValues(hydrated)
        setValues(hydrated)
        setLockedFields(res.admin_overridden_fields ?? [])
        setUnlockQueue([])
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load laptop details')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!canonicalId) {
      setDetail(null)
      setInitialValues(null)
      setValues(null)
      setSaveResult(null)
      setSaveError(null)
      setConfirmDiscard(false)
      setUnlockQueue([])
      return
    }
    setActiveSection('pricing')
    setSaveResult(null)
    setSaveError(null)
    setConfirmDiscard(false)
    loadDetail(canonicalId)
  }, [canonicalId])

  const fieldErrors = useMemo(() => {
    if (!values) return {}
    return validateAdminForm(values, dirtyKeys, isAr)
  }, [values, dirtyKeys, isAr])

  const hasValidationErrors = Object.keys(fieldErrors).length > 0

  const dirtyCountBySection = useMemo(() => {
    const counts: Partial<Record<AdminLaptopSectionId, number>> = {}
    const dirtySet = new Set(dirtyKeys)
    for (const def of ADMIN_FIELD_DEFS) {
      if (dirtySet.has(def.key)) {
        counts[def.section] = (counts[def.section] ?? 0) + 1
      }
    }
    return counts
  }, [dirtyKeys])

  const sectionFields = useMemo(
    () => ADMIN_FIELD_DEFS.filter((def) => def.section === activeSection),
    [activeSection],
  )

  if (!canonicalId) return null

  const lockedSet = new Set(lockedFields)
  const unlockSet = new Set(unlockQueue)

  const handleFieldChange = (key: AdminEditableFieldKey, nextVal: string | boolean) => {
    setValues((prev) => (prev ? { ...prev, [key]: nextVal } : prev))
    setConfirmDiscard(false)
    setSaveError(null)
  }

  const handleResetField = (key: AdminEditableFieldKey) => {
    if (!initialValues) return
    setValues((prev) => (prev ? { ...prev, [key]: initialValues[key] } : prev))
    setConfirmDiscard(false)
  }

  const handleToggleUnlock = (key: AdminEditableFieldKey) => {
    setUnlockQueue((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    )
    setConfirmDiscard(false)
  }

  const handleCopyCanonicalId = async () => {
    try {
      await navigator.clipboard.writeText(canonicalId)
      setCopiedId(true)
      setTimeout(() => setCopiedId(false), 1800)
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!values || !initialValues || !hasUnsavedChanges || hasValidationErrors || saving) return

    const payload = buildAdminPatchPayload(values, initialValues, unlockQueue)
    setSaving(true)
    setSaveError(null)
    try {
      const response = await updateAdminLaptopSpecs(canonicalId, payload)
      const refreshedValues = detailToFormValues(response.laptop)
      setDetail(response.laptop)
      setInitialValues(refreshedValues)
      setValues(refreshedValues)
      setLockedFields(response.admin_overridden_fields)
      setUnlockQueue([])
      setConfirmDiscard(false)
      setSaveResult(response)
      onSaved?.(response)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save laptop specifications')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="modal-backdrop z-[var(--z-nested-modal)] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'تعديل مواصفات وسعر الجهاز' : 'Admin Edit Laptop Specifications'}
      onClick={handleRequestClose}
    >
      <div
        ref={frameRef}
        tabIndex={-1}
        className="relative flex flex-col w-full h-[100dvh] sm:h-auto sm:max-h-[92dvh] max-w-5xl rounded-none sm:rounded-[14px] border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-2)] overflow-hidden focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <header className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 sm:px-6 py-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cyan)]/40 bg-[var(--cyan-dim)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--cyan)]">
                  {isAr ? 'محرر الإدارة · TOPSIS' : 'Admin Editor · TOPSIS'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-raised)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                  <Lock className="w-3 h-3" strokeWidth={2} />
                  <span>{isAr ? 'للقراءة فقط' : 'READ-ONLY ID'}</span>
                </span>
              </div>

              <h2
                dir="auto"
                className="font-display text-[16px] sm:text-[18px] font-semibold text-[var(--text-primary)] leading-snug line-clamp-1"
              >
                {detail?.title || (isAr ? 'تعديل مواصفات اللابتوب' : 'Edit Laptop Specifications')}
              </h2>

              <div className="flex items-center gap-2 min-w-0">
                <code
                  dir="ltr"
                  title={canonicalId}
                  className="truncate max-w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1 text-[11.5px] text-[var(--text-secondary)] select-all"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {canonicalId}
                </code>
                <button
                  type="button"
                  onClick={handleCopyCanonicalId}
                  aria-label={isAr ? 'نسخ المعرف' : 'Copy canonical ID'}
                  className="inline-flex items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-raised)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] shrink-0"
                >
                  {copiedId ? (
                    <Check className="w-3.5 h-3.5 text-[var(--success)]" strokeWidth={2.2} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRequestClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="modal-close shrink-0"
            >
              <X className="w-4.5 h-4.5" strokeWidth={1.8} />
            </button>
          </div>
        </header>

        {/* Loading / Error / Form */}
        {loading && (
          <div className="flex-1 p-6 space-y-4 overflow-y-auto">
            <div className="h-6 w-48 rounded bg-[var(--bg-raised)] animate-pulse" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-16 rounded-[8px] bg-[var(--bg-raised)] animate-pulse" />
              ))}
            </div>
          </div>
        )}

        {!loading && loadError && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
            <p className="text-[14px] font-medium text-[var(--danger)]">{loadError}</p>
            <button
              type="button"
              onClick={() => loadDetail(canonicalId)}
              className="btn btn-secondary btn-sm min-h-[42px]"
            >
              {isAr ? 'إعادة المحاولة' : 'Retry'}
            </button>
          </div>
        )}

        {!loading && !loadError && values && (
          <form onSubmit={handleSave} className="flex-1 min-h-0 flex flex-col">
            {/* Post-save TOPSIS Score Impact Banner */}
            {saveResult && (
              <div
                role="status"
                className="shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-raised)] px-4 sm:px-6 py-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--success)]">
                    <Sparkles className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span>
                      {isAr
                        ? `تم حفظ ${saveResult.updated_fields.length} حقل وإعادة حساب مؤشرات TOPSIS`
                        : `Saved ${saveResult.updated_fields.length} field(s) & recalculated TOPSIS scores`}
                    </span>
                  </div>
                  <span
                    className="text-[11px] text-[var(--text-muted)] tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {isAr
                      ? `${saveResult.admin_overridden_fields.length} حقل محمي`
                      : `${saveResult.admin_overridden_fields.length} locked`}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {SCORE_DELTA_LABELS.map(({ key, en, ar }) => {
                    const beforeVal = (saveResult.metrics_before as Record<string, number | null | undefined>)[key]
                    const afterVal = (saveResult.metrics_after as Record<string, number | null | undefined>)[key]
                    const delta = saveResult.metrics_delta[key] ?? 0
                    if (beforeVal == null || afterVal == null) return null
                    if (Math.abs(delta) < 0.05 && key !== 'value_score') return null
                    const positive = delta > 0
                    const negative = delta < 0
                    return (
                      <div
                        key={key}
                        className="inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11.5px] tabular-nums"
                      >
                        <span className="font-medium text-[var(--text-secondary)]">
                          {isAr ? ar : en}:
                        </span>
                        <span className="text-[var(--text-muted)]">{beforeVal.toFixed(1)}</span>
                        <span className="text-[var(--text-muted)]">→</span>
                        <span className="font-semibold text-[var(--text-primary)]">{afterVal.toFixed(1)}</span>
                        {Math.abs(delta) >= 0.05 && (
                          <span
                            className={`font-semibold ${
                              positive
                                ? 'text-[var(--success)]'
                                : negative
                                ? 'text-[var(--danger)]'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            ({positive ? `+${delta.toFixed(1)}` : delta.toFixed(1)})
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Mobile / Tablet horizontal section strip */}
            <nav
              aria-label={isAr ? 'أقسام المواصفات' : 'Specification sections'}
              className="lg:hidden shrink-0 flex items-center gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5"
            >
              {ADMIN_SECTIONS.map((sec) => {
                const count = dirtyCountBySection[sec.id] ?? 0
                const isActive = activeSection === sec.id
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium min-h-[36px] transition-colors ${
                      isActive
                        ? 'border-[var(--gold)] bg-[var(--gold-dim)] text-[var(--gold-bright)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-raised)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span>{isAr ? sec.labelAr : sec.labelEn}</span>
                    {count > 0 && (
                      <span className="rounded-full bg-[var(--gold-cta)] px-1.5 text-[10px] font-bold text-[#121821] tabular-nums">
                        {count}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>

            {/* Body split: Desktop rail + Form grid */}
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
              <aside
                aria-label={isAr ? 'أقسام التحرير' : 'Editor sections'}
                className="hidden lg:flex lg:flex-col w-56 shrink-0 border-e border-[var(--border-subtle)] bg-[var(--bg-raised)]/40 p-3 gap-1 overflow-y-auto"
              >
                {ADMIN_SECTIONS.map((sec) => {
                  const count = dirtyCountBySection[sec.id] ?? 0
                  const isActive = activeSection === sec.id
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setActiveSection(sec.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-[8px] px-3 py-2 text-start text-[12.5px] font-medium transition-colors min-h-[38px] ${
                        isActive
                          ? 'bg-[var(--bg-surface)] border border-[var(--gold)] text-[var(--gold-bright)] shadow-xs'
                          : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="truncate">{isAr ? sec.labelAr : sec.labelEn}</span>
                      {count > 0 && (
                        <span className="rounded-full bg-[var(--gold-cta)] px-1.5 py-0.5 text-[10px] font-bold text-[#121821] tabular-nums">
                          {count}
                        </span>
                      )}
                    </button>
                  )
                })}
              </aside>

              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {sectionFields.map((def) => {
                    const isDirty = Boolean(initialValues && values[def.key] !== initialValues[def.key])
                    const isLocked = lockedSet.has(def.key)
                    const willUnlock = unlockSet.has(def.key)
                    const errMsg = fieldErrors[def.key]
                    const inputId = `admin-edit-${def.key}`

                    if (def.kind === 'boolean') {
                      return (
                        <div
                          key={def.key}
                          className={`sm:col-span-1 flex items-center justify-between gap-3 rounded-[10px] border p-3.5 min-h-[58px] ${
                            isDirty
                              ? 'border-[var(--gold)] bg-[var(--gold-dim)]/30'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-input)]'
                          }`}
                        >
                          <div className="min-w-0">
                            <label
                              htmlFor={inputId}
                              className="block text-[13px] font-medium text-[var(--text-primary)] cursor-pointer"
                            >
                              {isAr ? def.labelAr : def.labelEn}
                            </label>
                            {isLocked && (
                              <span className="inline-flex items-center gap-1 text-[10.5px] text-[var(--cyan)] mt-0.5">
                                <Lock className="w-3 h-3" />
                                {willUnlock
                                  ? isAr
                                    ? 'سيتم إلغاء القفل'
                                    : 'Will unlock on save'
                                  : isAr
                                  ? 'محمي من السكرابر'
                                  : 'Locked from scraper'}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isLocked && (
                              <button
                                type="button"
                                onClick={() => handleToggleUnlock(def.key)}
                                title={
                                  willUnlock
                                    ? isAr
                                      ? 'إبقاء القفل'
                                      : 'Keep locked'
                                    : isAr
                                    ? 'فتح القفل للسماح بالتحديث التلقائي'
                                    : 'Unlock field for future scrapes'
                                }
                                className="p-1.5 rounded border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              >
                                {willUnlock ? <LockOpen className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                              </button>
                            )}
                            <input
                              id={inputId}
                              type="checkbox"
                              checked={Boolean(values[def.key])}
                              onChange={(e) => handleFieldChange(def.key, e.target.checked)}
                              className="h-5 w-5 accent-[var(--gold-cta)] cursor-pointer"
                            />
                          </div>
                        </div>
                      )
                    }

                    return (
                      <div
                        key={def.key}
                        className={def.kind === 'csv' || def.key === 'title' || def.key === 'thumbnail_url' ? 'sm:col-span-2' : 'sm:col-span-1'}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label
                            htmlFor={inputId}
                            className="text-[12.5px] font-medium text-[var(--text-secondary)] truncate"
                          >
                            {isAr ? def.labelAr : def.labelEn}
                            {def.required && <span className="text-[var(--gold-bright)] ms-1">*</span>}
                          </label>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isLocked && (
                              <button
                                type="button"
                                onClick={() => handleToggleUnlock(def.key)}
                                title={
                                  willUnlock
                                    ? isAr
                                      ? 'إبقاء القفل'
                                      : 'Keep locked'
                                    : isAr
                                    ? 'إلغاء قفل الحقل عند الحفظ'
                                    : 'Unlock field on save'
                                }
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium border ${
                                  willUnlock
                                    ? 'border-[var(--warning)]/50 bg-[var(--warning-dim)] text-[var(--warning)]'
                                    : 'border-[var(--cyan)]/40 bg-[var(--cyan-dim)] text-[var(--cyan)]'
                                }`}
                              >
                                {willUnlock ? <LockOpen className="w-2.5 h-2.5" /> : <Lock className="w-2.5 h-2.5" />}
                                <span>{willUnlock ? (isAr ? 'فتح' : 'Unlock') : isAr ? 'محمي' : 'Locked'}</span>
                              </button>
                            )}

                            {isDirty && (
                              <button
                                type="button"
                                onClick={() => handleResetField(def.key)}
                                aria-label={
                                  isAr
                                    ? `إعادة تعيين ${def.labelAr}`
                                    : `Reset ${def.labelEn}`
                                }
                                title={isAr ? 'تراجع عن تعديل هذا الحقل' : 'Revert field'}
                                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] text-[var(--gold-bright)] hover:bg-[var(--gold-dim)]"
                              >
                                <RotateCcw className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <input
                          id={inputId}
                          type={def.kind === 'number' ? 'number' : 'text'}
                          dir={def.dir || 'auto'}
                          min={def.min}
                          max={def.max}
                          step={def.step}
                          value={String(values[def.key] ?? '')}
                          onChange={(e) => handleFieldChange(def.key, e.target.value)}
                          className={`w-full min-h-[44px] rounded-[8px] border px-3 py-2 text-[13.5px] text-[var(--text-primary)] bg-[var(--bg-input)] focus:outline-none transition-colors ${
                            def.kind === 'number' ? 'tabular-nums' : ''
                          } ${
                            errMsg
                              ? 'border-[var(--danger)] focus:border-[var(--danger)]'
                              : isDirty
                              ? 'border-[var(--gold)] focus:border-[var(--gold-cta)]'
                              : 'border-[var(--border-subtle)] focus:border-[var(--cyan)]'
                          }`}
                        />

                        {errMsg && (
                          <p className="mt-1 text-[11.5px] font-medium text-[var(--danger)]">
                            {errMsg}
                          </p>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <footer className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 sm:px-6 py-3 space-y-2.5">
              {saveError && (
                <p role="alert" className="text-[12.5px] font-medium text-[var(--danger)]">
                  {saveError}
                </p>
              )}

              {confirmDiscard && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--warning)]/50 bg-[var(--warning-dim)] px-3 py-2 text-[12px] text-[var(--warning)]">
                  <span>
                    {isAr
                      ? 'لديك تعديلات غير محفوظة. هل تريد الإغلاق وتجاهلها؟'
                      : 'You have unsaved changes. Discard and close?'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDiscard(false)}
                      className="rounded px-2.5 py-1 text-[11.5px] font-medium border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    >
                      {isAr ? 'استمرار التحرير' : 'Keep editing'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDiscard(false)
                        onClose()
                      }}
                      className="rounded px-2.5 py-1 text-[11.5px] font-semibold bg-[var(--danger)] text-white"
                    >
                      {isAr ? 'تجاهل وإغلاق' : 'Discard'}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="text-[12px] text-[var(--text-muted)] tabular-nums">
                  {hasUnsavedChanges
                    ? isAr
                      ? `${dirtyKeys.length} تعديل معلق · سيتم حماية الحقول المعدلة تلقائياً`
                      : `${dirtyKeys.length} pending edit(s) · edited fields lock automatically`
                    : isAr
                    ? 'عدّل أي مواصفة أو سعر ثم احفظ لإعادة حساب التقييم'
                    : 'Modify any specification or price, then save to recompute TOPSIS'}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRequestClose}
                    className="btn btn-secondary btn-sm min-h-[44px] justify-center"
                  >
                    {isAr ? 'إغلاق' : 'Close'}
                  </button>
                  <button
                    type="submit"
                    disabled={!hasUnsavedChanges || hasValidationErrors || saving}
                    className="inline-flex items-center justify-center gap-2 rounded-[8px] px-4 py-2.5 min-h-[44px] text-[13px] font-semibold bg-[var(--gold-cta)] hover:bg-[var(--gold-cta-hover)] text-[#121821] disabled:opacity-50 disabled:cursor-not-allowed transition-colors tabular-nums"
                  >
                    <Save className="w-4 h-4" strokeWidth={2} />
                    <span>
                      {saving
                        ? isAr
                          ? 'جاري الحفظ والحساب...'
                          : 'Saving & Recomputing...'
                        : isAr
                        ? `حفظ وإعادة حساب TOPSIS (${dirtyKeys.length})`
                        : `Save & Recalculate TOPSIS (${dirtyKeys.length})`}
                    </span>
                  </button>
                </div>
              </div>
            </footer>
          </form>
        )}
      </div>
    </div>
  )
}
