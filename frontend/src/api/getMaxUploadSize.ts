/**
 * Asks the backend for the largest image it accepts, in bytes. Returns null when the limit cannot
 * be read: the app then leaves the size check to the server, which always enforces it.
 */
export async function getMaxUploadSize(signal?: AbortSignal): Promise<number | null> {
  try {
    const response = await fetch('/api/config', { signal })
    if (!response.ok) {
      return null
    }

    const data: { maxUploadSizeBytes?: unknown } | null = await response.json()
    const limit = data?.maxUploadSizeBytes
    return typeof limit === 'number' && limit > 0 ? limit : null
  } catch {
    return null
  }
}
