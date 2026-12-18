import { afterEach, describe, expect, it, vi } from 'vitest'
import { getMaxUploadSize } from './getMaxUploadSize'

function respondWith(status: number, body: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

describe('getMaxUploadSize', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks the config endpoint and returns the limit in bytes', async () => {
    const fetchMock = respondWith(200, { maxUploadSizeBytes: 2 * 1024 * 1024 })

    await expect(getMaxUploadSize()).resolves.toBe(2 * 1024 * 1024)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/config')
  })

  it('lets the caller cancel the request', async () => {
    const fetchMock = respondWith(200, { maxUploadSizeBytes: 1024 })
    const controller = new AbortController()

    await getMaxUploadSize(controller.signal)

    expect(fetchMock.mock.calls[0][1]?.signal).toBe(controller.signal)
  })

  it('returns null when the server answers with an error', async () => {
    respondWith(500, { error: 'Internal server error' })

    await expect(getMaxUploadSize()).resolves.toBeNull()
  })

  it.each([
    ['is missing', {}],
    ['is not a number', { maxUploadSizeBytes: '5' }],
    ['is zero', { maxUploadSizeBytes: 0 }],
    ['is negative', { maxUploadSizeBytes: -1 }],
  ])('returns null when the limit %s', async (_case, body) => {
    respondWith(200, body)

    await expect(getMaxUploadSize()).resolves.toBeNull()
  })

  it('returns null when the answer is not JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<html></html>', { status: 200 }))

    await expect(getMaxUploadSize()).resolves.toBeNull()
  })

  it('returns null when the server cannot be reached', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(getMaxUploadSize()).resolves.toBeNull()
  })
})
