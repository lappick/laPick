import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCatalog, fetchRecommendations } from '../services/api'
import { fetchScrapingBatchLogs, submitBatchReview } from '../services/scrapingApi'
import {
  addToWishlist,
  clearTokens,
  fetchWishlist,
  removeFromWishlist,
  storeTokens,
  updateWishlistPreferences,
} from '../services/usersApi'
import {
  generateIdempotencyKey,
  IDEMPOTENCY_HEADER,
  isMutatingMethod,
} from '../utils/idempotency'

function getHeader(headersInit: HeadersInit | undefined, name: string): string | null {
  if (!headersInit) return null
  return new Headers(headersInit).get(name)
}

describe('idempotency utility', () => {
  it('detects mutating HTTP methods', () => {
    expect(isMutatingMethod('POST')).toBe(true)
    expect(isMutatingMethod('put')).toBe(true)
    expect(isMutatingMethod('PATCH')).toBe(true)
    expect(isMutatingMethod('delete')).toBe(true)
    expect(isMutatingMethod('GET')).toBe(false)
    expect(isMutatingMethod('HEAD')).toBe(false)
    expect(isMutatingMethod('OPTIONS')).toBe(false)
    expect(isMutatingMethod(undefined)).toBe(false)
  })

  it('generates unique non-empty keys within 255 characters', () => {
    const k1 = generateIdempotencyKey()
    const k2 = generateIdempotencyKey()
    expect(k1.length).toBeGreaterThan(0)
    expect(k1.length).toBeLessThanOrEqual(255)
    expect(k1).not.toBe(k2)
  })

  it('falls back to crypto.getRandomValues UUIDv4 formatting when randomUUID is unavailable', () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (arr: Uint8Array) => {
        for (let i = 0; i < arr.length; i++) arr[i] = i
        return arr
      },
    })
    try {
      const key = generateIdempotencyKey()
      expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('falls back to timestamp+random key when crypto is unavailable', () => {
    vi.stubGlobal('crypto', undefined)
    try {
      const key = generateIdempotencyKey()
      expect(key).toMatch(/^[0-9a-z]+-[0-9a-z]+$/)
      expect(key.length).toBeLessThanOrEqual(255)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('frontend API idempotency integration', () => {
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

  it('attaches Idempotency-Key to usersApi mutating requests, omits on GET, and reuses on 401 retry', async () => {
    storeTokens('expired-token')
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
      .mockResolvedValueOnce(new Response('', { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ accessToken: 'fresh-token' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ canonicalId: '1' }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ canonicalId: '1' }), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))

    await fetchWishlist()
    expect(getHeader(fetchMock.mock.calls[0][1]?.headers, IDEMPOTENCY_HEADER)).toBeNull()

    await addToWishlist({ canonicalId: '1' } as never)
    const firstPostKey = getHeader(fetchMock.mock.calls[1][1]?.headers, IDEMPOTENCY_HEADER)
    const refreshKey = getHeader(fetchMock.mock.calls[2][1]?.headers, IDEMPOTENCY_HEADER)
    const retryPostKey = getHeader(fetchMock.mock.calls[3][1]?.headers, IDEMPOTENCY_HEADER)

    expect(firstPostKey).toBeTruthy()
    expect(refreshKey).toBeTruthy()
    expect(retryPostKey).toBe(firstPostKey)
    expect(refreshKey).not.toBe(firstPostKey)

    await updateWishlistPreferences('1', { notifyOnDrop: true } as never)
    const patchKey = getHeader(fetchMock.mock.calls[4][1]?.headers, IDEMPOTENCY_HEADER)
    expect(patchKey).toBeTruthy()
    expect(patchKey).not.toBe(firstPostKey)

    await removeFromWishlist('1')
    const deleteKey = getHeader(fetchMock.mock.calls[5][1]?.headers, IDEMPOTENCY_HEADER)
    expect(deleteKey).toBeTruthy()
    expect(deleteKey).not.toBe(patchKey)
  })

  it('falls back gracefully when recommend session-token fetch rejects and still sends Idempotency-Key', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'OK', recommendations: [] }), { status: 200 }))

    await fetchRecommendations({ budget_egp: 45000, persona: 'balanced' }, false)
    expect(getHeader(fetchMock.mock.calls[1][1]?.headers, IDEMPOTENCY_HEADER)).toBeTruthy()
  })

  it('attaches Idempotency-Key on fetchRecommendations and reuses it on 403 retry while omitting on GET', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ items: [], total: 0 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: 'tok-1', expires_in_seconds: 900 }), { status: 200 }))
      .mockResolvedValueOnce(new Response('forbidden', { status: 403 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ token: 'tok-2', expires_in_seconds: 900 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'OK', recommendations: [] }), { status: 200 }))

    await fetchCatalog()
    expect(getHeader(fetchMock.mock.calls[0][1]?.headers, IDEMPOTENCY_HEADER)).toBeNull()

    await fetchRecommendations({ budget_egp: 45000, persona: 'balanced' })
    expect(getHeader(fetchMock.mock.calls[1][1]?.headers, IDEMPOTENCY_HEADER)).toBeNull()
    const firstRecommendKey = getHeader(fetchMock.mock.calls[2][1]?.headers, IDEMPOTENCY_HEADER)
    const retryRecommendKey = getHeader(fetchMock.mock.calls[4][1]?.headers, IDEMPOTENCY_HEADER)

    expect(firstRecommendKey).toBeTruthy()
    expect(retryRecommendKey).toBe(firstRecommendKey)
  })

  it('attaches Idempotency-Key on submitBatchReview and omits on fetchScrapingBatchLogs', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'APPROVED' }), { status: 200 }))

    await fetchScrapingBatchLogs()
    expect(getHeader(fetchMock.mock.calls[0][1]?.headers, IDEMPOTENCY_HEADER)).toBeNull()

    await submitBatchReview('batch-1', 'APPROVED' as never, 'looks good')
    expect(getHeader(fetchMock.mock.calls[1][1]?.headers, IDEMPOTENCY_HEADER)).toBeTruthy()
  })

  it('propagates fallback error message when fetchScrapingBatchLogs receives non-JSON error body', async () => {
    fetchMock.mockResolvedValueOnce(new Response('not-json', { status: 502 }))

    await expect(fetchScrapingBatchLogs('INGESTED')).rejects.toThrow('Request failed (502)')
  })
})
