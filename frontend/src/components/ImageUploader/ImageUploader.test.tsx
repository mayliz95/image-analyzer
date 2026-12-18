import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ImageUploader from './ImageUploader'

const image = { url: 'blob:photo', name: 'perro.png' }
const png = new File(['image'], 'perro.png', { type: 'image/png' })

describe('ImageUploader', () => {
  describe('without an image', () => {
    it('offers a file input labelled for choosing or dragging an image', () => {
      render(<ImageUploader />)

      expect(screen.getByLabelText(/elige o arrastra una imagen/i)).toBeInTheDocument()
    })

    it('only lets the browser pick JPEG and PNG files', () => {
      render(<ImageUploader />)

      expect(screen.getByLabelText(/elige o arrastra una imagen/i)).toHaveAttribute(
        'accept',
        'image/jpeg,image/png',
      )
    })

    it('tells the user which formats and size are accepted', () => {
      render(<ImageUploader maxSizeBytes={5 * 1024 * 1024} />)

      expect(screen.getByText('Formatos JPG o PNG, hasta 5 MB')).toBeInTheDocument()
    })

    it('only mentions the formats while the maximum size is not known', () => {
      render(<ImageUploader maxSizeBytes={null} />)

      expect(screen.getByText('Formatos JPG o PNG')).toBeInTheDocument()
    })

    it('does not show a remove button', () => {
      render(<ImageUploader />)

      expect(screen.queryByRole('button', { name: /quitar imagen/i })).not.toBeInTheDocument()
    })

    it('reports the file chosen with the file picker', async () => {
      const onSelect = vi.fn()
      render(<ImageUploader onSelect={onSelect} />)

      await userEvent.upload(screen.getByLabelText(/elige o arrastra una imagen/i), png)

      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(onSelect).toHaveBeenCalledWith(png)
    })

    it('reports the file dropped on the area', () => {
      const onSelect = vi.fn()
      render(<ImageUploader onSelect={onSelect} />)

      fireEvent.drop(screen.getByText(/elige o arrastra una imagen/i), {
        dataTransfer: { files: [png] },
      })

      expect(onSelect).toHaveBeenCalledWith(png)
    })

    it('only takes the first file when several are dropped', () => {
      const onSelect = vi.fn()
      const other = new File(['other'], 'otro.png', { type: 'image/png' })
      render(<ImageUploader onSelect={onSelect} />)

      fireEvent.drop(screen.getByText(/elige o arrastra una imagen/i), {
        dataTransfer: { files: [png, other] },
      })

      expect(onSelect).toHaveBeenCalledTimes(1)
      expect(onSelect).toHaveBeenCalledWith(png)
    })

    it('highlights the area while a file is dragged over it', () => {
      render(<ImageUploader />)
      const area = screen.getByText(/elige o arrastra una imagen/i).closest('label')!

      fireEvent.dragOver(area)
      expect(area).toHaveClass('is-dragging')

      fireEvent.dragLeave(area)
      expect(area).not.toHaveClass('is-dragging')
    })

    it('stops highlighting the area once the file is dropped', () => {
      render(<ImageUploader />)
      const area = screen.getByText(/elige o arrastra una imagen/i).closest('label')!

      fireEvent.dragOver(area)
      fireEvent.drop(area, { dataTransfer: { files: [png] } })

      expect(area).not.toHaveClass('is-dragging')
    })

    it('shows an error message when there is one', () => {
      render(<ImageUploader error="Formato no válido." />)

      expect(screen.getByRole('alert')).toHaveTextContent('Formato no válido.')
    })

    it('does not show an alert when there is no error', () => {
      render(<ImageUploader />)

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('with an image', () => {
    it('shows the selected image in place of the selection area', () => {
      render(<ImageUploader image={image} />)

      expect(screen.getByRole('img', { name: /imagen seleccionada/i })).toHaveAttribute(
        'src',
        'blob:photo',
      )
      expect(screen.queryByLabelText(/elige o arrastra una imagen/i)).not.toBeInTheDocument()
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
