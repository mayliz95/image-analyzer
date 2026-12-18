import { formatSize } from './formatSize'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png']

/**
 * Returns a message for the user when the file cannot be analyzed, or null when it is valid.
 * Checking here only saves the user a wait: the server validates again. When the size limit of
 * the server is not known (`null`), only the format is checked.
 */
export function validateImage(file: File, maxSizeBytes: number | null): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return 'Formato no válido. Elige una imagen JPG o PNG.'
  }

  if (maxSizeBytes !== null && file.size > maxSizeBytes) {
    return `La imagen es demasiado grande. El tamaño máximo es ${formatSize(maxSizeBytes)}.`
  }

  return null
}
