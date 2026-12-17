import { describe, expect, it } from 'vitest'
import { MAX_IMAGE_SIZE_BYTES, validateImage } from './validateImage'

function fileOf(type: string, size = 1024) {
  const file = new File(['x'], 'file', { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

describe('validateImage', () => {
  it('accepts a PNG image', () => {
    expect(validateImage(fileOf('image/png'))).toBeNull()
  })

  it('accepts a JPEG image', () => {
    expect(validateImage(fileOf('image/jpeg'))).toBeNull()
  })

  it('rejects other image formats', () => {
    expect(validateImage(fileOf('image/gif'))).toBe(
      'Formato no válido. Elige una imagen JPG o PNG.',
    )
    expect(validateImage(fileOf('image/webp'))).toBe(
      'Formato no válido. Elige una imagen JPG o PNG.',
    )
  })

  it('rejects files that are not images', () => {
    expect(validateImage(fileOf('text/plain'))).toBe(
      'Formato no válido. Elige una imagen JPG o PNG.',
    )
    expect(validateImage(fileOf(''))).toBe('Formato no válido. Elige una imagen JPG o PNG.')
  })

  it('accepts an image of exactly the maximum size', () => {
    expect(validateImage(fileOf('image/png', MAX_IMAGE_SIZE_BYTES))).toBeNull()
  })

  it('rejects an image larger than the maximum size', () => {
    expect(validateImage(fileOf('image/png', MAX_IMAGE_SIZE_BYTES + 1))).toBe(
      'La imagen es demasiado grande. El tamaño máximo es 5 MB.',
    )
  })
})
