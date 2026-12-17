import type { AnalyzeResponse, Tag } from '../types/analysis'

const UNEXPECTED_ERROR = 'Ocurrió un error inesperado. Inténtalo de nuevo.'

// The server explains its errors in English for developers; the user gets a message by status.
const ERROR_MESSAGES: Record<number, string> = {
  400: 'No se pudo enviar la imagen. Inténtalo de nuevo.',
  413: 'La imagen es demasiado grande. El tamaño máximo es 5 MB.',
  415: 'Formato no válido. Elige una imagen JPG o PNG.',
  502: 'El servicio de análisis no está disponible en este momento. Inténtalo más tarde.',
  504: 'El servicio de análisis tardó demasiado en responder. Inténtalo de nuevo.',
}

/** Sends the image to the backend and returns the tags found. Rejects with a message for the user. */
export async function analyzeImage(file: File, signal?: AbortSignal): Promise<Tag[]> {
  const body = new FormData()
  body.append('image', file)

  let response: Response
  try {
    response = await fetch('/api/analyze', { method: 'POST', body, signal })
  } catch (error) {
    // A cancelled request is not a connection problem: the caller decides what to do with it.
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new Error(
      'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.',
      { cause: error },
    )
  }

  if (!response.ok) {
    throw new Error(ERROR_MESSAGES[response.status] ?? UNEXPECTED_ERROR)
  }

  const data: Partial<AnalyzeResponse> | null = await response.json().catch(() => null)
  if (!Array.isArray(data?.tags)) {
    throw new Error(UNEXPECTED_ERROR)
  }

  return data.tags
}
