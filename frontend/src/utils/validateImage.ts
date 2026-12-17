// Same limits as the backend. Checking here only saves the user a wait: the server validates again.
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png']

/** Returns a message for the user when the file cannot be analyzed, or null when it is valid. */
export function validateImage(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return 'Formato no válido. Elige una imagen JPG o PNG.'
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'La imagen es demasiado grande. El tamaño máximo es 5 MB.'
  }

  return null
}
