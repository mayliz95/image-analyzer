import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ImageUploader from './ImageUploader'

const image = { url: 'blob:photo', name: 'perro.png' }

describe('ImageUploader', () => {
  describe('without an image', () => {
    it('offers a file input labelled for choosing an image', () => {
      render(<ImageUploader />)

      expect(screen.getByLabelText(/elige una imagen/i)).toBeInTheDocument()
    })

    it('only lets the browser pick JPEG and PNG files', () => {
      render(<ImageUploader />)

      expect(screen.getByLabelText(/elige una imagen/i)).toHaveAttribute(
        'accept',
        'image/jpeg,image/png',
      )
    })

    it('tells the user which formats and size are accepted', () => {
      render(<ImageUploader />)

      expect(screen.getByText(/jpg o png/i)).toBeInTheDocument()
      expect(screen.getByText(/5 mb/i)).toBeInTheDocument()
    })

    it('does not show a remove button', () => {
      render(<ImageUploader />)

      expect(screen.queryByRole('button', { name: /quitar imagen/i })).not.toBeInTheDocument()
    })
  })

  describe('with an image', () => {
    it('shows the selected image in place of the selection area', () => {
      render(<ImageUploader image={image} />)

      expect(screen.getByRole('img', { name: /imagen seleccionada/i })).toHaveAttribute(
        'src',
        'blob:photo',
      )
      expect(screen.queryByLabelText(/elige una imagen/i)).not.toBeInTheDocument()
    })

    it('shows the name of the file', () => {
      render(<ImageUploader image={image} />)

      expect(screen.getByText('perro.png')).toBeInTheDocument()
    })

    it('lets the user remove the image to try another one', async () => {
      const onRemove = vi.fn()
      render(<ImageUploader image={image} onRemove={onRemove} />)

      await userEvent.click(screen.getByRole('button', { name: /quitar imagen/i }))

      expect(onRemove).toHaveBeenCalledTimes(1)
    })
  })
})
