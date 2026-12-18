import { describe, expect, it } from 'vitest'
import { validateImage } from './validateImage'

const MAX = 5 * 1024 * 1024

function fileOf(type: string, size = 1024) {
  const file = new File(['x'], 'file', { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

describe('validateImage', () => {
  it('accepts a PNG image', () => {
    expect(validateImage(fileOf('image/png'), MAX)).toBeNull()
  })

  it('accepts a JPEG image', () => {
    expect(validateImage(fileOf('image/jpeg'), MAX)).toBeNull()
  })

  it('rejects other image formats', () => {
    expect(validateImage(fileOf('image/gif'), MAX)).toBe(
      'Formato no válido. Elige una imagen JPG o PNG.',
    )
    expect(validateImage(fileOf('image/webp'), MAX)).toBe(
      'Formato no válido. Elige una imagen JPG o PNG.',
    )
  })

  it('rejects files that are not images', () => {
    expect(validateImage(fileOf('text/plain'), MAX)).toBe(
      'Formato no válido. Elige una imagen JPG o PNG.',
    )
    expect(validateImage(fileOf(''), MAX)).toBe('Formato no válido. Elige una imagen JPG o PNG.')
  })

  it('accepts an image of exactly the maximum size', () => {
    expect(validateImage(fileOf('image/png', MAX), MAX)).toBeNull()
  })

  it('rejects an image larger than the maximum size and says what the maximum is', () => {
    expect(validateImage(fileOf('image/png', MAX + 1), MAX)).toBe(
      'La imagen es demasiado grande. El tamaño máximo es 5 MB.',
    )
    expect(validateImage(fileOf('image/png', 3 * 1024 * 1024), 2 * 1024 * 1024)).toBe(
      'La imagen es demasiado grande. El tamaño máximo es 2 MB.',
    )
  })

  it('leaves the size check to the server when the maximum is not known', () => {
    expect(validateImage(fileOf('image/png', 50 * 1024 * 1024), null)).toBeNull()
  })

  it('still checks the format when the maximum is not known', () => {
    expect(validateImage(fileOf('image/gif'), null)).toBe(
      'Formato no válido. Elige una imagen JPG o PNG.',
    )
  })
})
