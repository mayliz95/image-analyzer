import { afterEach, describe, expect, it, vi } from 'vitest'
import { analyzeImage } from './analyzeImage'

const png = new File(['image'], 'perro.png', { type: 'image/png' })
const tags = [
  { label: 'Perro', confidence: 0.98 },
  { label: 'Parque', confidence: 0.47 },
]

function respondWith(status: number, body: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

describe('analyzeImage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends the image to the analyze endpoint as multipart form data', async () => {
    const fetchMock = respondWith(200, { tags })

    await analyzeImage(png)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]
    const body = options?.body
    expect(url).toBe('/api/analyze')
    expect(options?.method).toBe('POST')
    expect(body).toBeInstanceOf(FormData)
    if (body instanceof FormData) {
      expect(body.get('image')).toBe(png)
    }
  })

  it('returns the tags of the response', async () => {
    respondWith(200, { tags })

    await expect(analyzeImage(png)).resolves.toEqual(tags)
  })

  it('lets the caller cancel the request', async () => {
    const fetchMock = respondWith(200, { tags })
    const controller = new AbortController()

    await analyzeImage(png, controller.signal)

    expect(fetchMock.mock.calls[0][1]?.signal).toBe(controller.signal)
  })

  it.each([
    [413, 'La imagen es demasiado grande. El tamaño máximo es 5 MB.'],
    [415, 'Formato no válido. Elige una imagen JPG o PNG.'],
    [
      502,
      'El servicio de análisis no está disponible en este momento. Inténtalo más tarde.',
    ],
    [504, 'El servicio de análisis tardó demasiado en responder. Inténtalo de nuevo.'],
    [400, 'No se pudo enviar la imagen. Inténtalo de nuevo.'],
    [500, 'Ocurrió un error inesperado. Inténtalo de nuevo.'],
  ])('explains a %i response to the user in Spanish', async (status, message) => {
    respondWith(status, { error: 'Technical message from the server' })

    await expect(analyzeImage(png)).rejects.toThrow(message)
  })

  it('explains the error even when the server does not answer with JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('Bad gateway', { status: 502 }))

    await expect(analyzeImage(png)).rejects.toThrow(
      'El servicio de análisis no está disponible en este momento. Inténtalo más tarde.',
    )
  })

  it('explains that the server cannot be reached', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(analyzeImage(png)).rejects.toThrow(
      'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.',
    )
  })

  it('does not hide a cancelled request behind a connection error', async () => {
    const cancelled = new DOMException('The operation was aborted.', 'AbortError')
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(cancelled)

    await expect(analyzeImage(png)).rejects.toBe(cancelled)
  })

  it('rejects a successful response that does not have the expected shape', async () => {
    respondWith(200, { something: 'else' })

    await expect(analyzeImage(png)).rejects.toThrow(
      'Ocurrió un error inesperado. Inténtalo de nuevo.',
    )
  })
})
