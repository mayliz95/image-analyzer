import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const png = new File(['image'], 'perro.png', { type: 'image/png' })
const gif = new File(['image'], 'animacion.gif', { type: 'image/gif' })

// The browser's "accept" filter is bypassed so that the app's own validation can be tested.
const user = userEvent.setup({ applyAccept: false })

function chooseImage(file: File) {
  return user.upload(screen.getByLabelText(/elige o arrastra una imagen/i), file)
}

describe('App', () => {
  beforeEach(() => {
    // jsdom does not implement object URLs.
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
  })

  it('shows the title of the application', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { level: 1, name: 'Analizador de imágenes' }),
    ).toBeInTheDocument()
  })

  it('explains what the application does', () => {
    render(<App />)

    expect(
      screen.getByText(/sube una imagen y descubre qué contiene/i),
    ).toBeInTheDocument()
  })

  it('lets the user choose an image', () => {
    render(<App />)

    expect(screen.getByLabelText(/elige o arrastra una imagen/i)).toBeInTheDocument()
  })

  it('shows the analyze button disabled until there is an image', () => {
    render(<App />)

    expect(screen.getByRole('button', { name: 'Analizar' })).toBeDisabled()
  })

  it('tells the user where the tags will appear before analyzing anything', () => {
    render(<App />)

    expect(screen.getByText(/aquí aparecerán las etiquetas/i)).toBeInTheDocument()
  })

  describe('choosing an image', () => {
    it('shows a preview with the name of the file', async () => {
      render(<App />)

      await chooseImage(png)

      expect(screen.getByRole('img', { name: /imagen seleccionada/i })).toHaveAttribute(
        'src',
        'blob:preview',
      )
      expect(screen.getByText('perro.png')).toBeInTheDocument()
      expect(URL.createObjectURL).toHaveBeenCalledWith(png)
    })

    it('enables the analyze button', async () => {
      render(<App />)

      await chooseImage(png)

      expect(screen.getByRole('button', { name: 'Analizar' })).toBeEnabled()
    })

    it('accepts an image dropped on the selection area', () => {
      render(<App />)

      fireEvent.drop(screen.getByText(/elige o arrastra una imagen/i), {
        dataTransfer: { files: [png] },
      })

      expect(screen.getByRole('img', { name: /imagen seleccionada/i })).toBeInTheDocument()
    })
  })

  describe('choosing a file that is not valid', () => {
    it('shows an error and no preview', async () => {
      render(<App />)

      await chooseImage(gif)

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Formato no válido. Elige una imagen JPG o PNG.',
      )
      expect(screen.queryByRole('img', { name: /imagen seleccionada/i })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Analizar' })).toBeDisabled()
      expect(URL.createObjectURL).not.toHaveBeenCalled()
    })

    it('shows the size error for an image that is too large', async () => {
      const big = new File(['image'], 'enorme.png', { type: 'image/png' })
      Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 })
      render(<App />)

      await chooseImage(big)

      expect(screen.getByRole('alert')).toHaveTextContent(
        'La imagen es demasiado grande. El tamaño máximo es 5 MB.',
      )
    })

    it('clears the error once a valid image is chosen', async () => {
      render(<App />)
      await chooseImage(gif)

      await chooseImage(png)

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByRole('img', { name: /imagen seleccionada/i })).toBeInTheDocument()
    })
  })

  describe('removing the image', () => {
    it('goes back to the selection area and disables the analyze button', async () => {
      render(<App />)
      await chooseImage(png)

      await user.click(screen.getByRole('button', { name: /quitar imagen/i }))

      expect(screen.getByLabelText(/elige o arrastra una imagen/i)).toBeInTheDocument()
      expect(screen.queryByRole('img', { name: /imagen seleccionada/i })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Analizar' })).toBeDisabled()
    })

    it('releases the memory used by the preview', async () => {
      render(<App />)
      await chooseImage(png)

      await user.click(screen.getByRole('button', { name: /quitar imagen/i }))

      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview')
    })

    it('lets the user choose another image afterwards', async () => {
      render(<App />)
      await chooseImage(png)
      await user.click(screen.getByRole('button', { name: /quitar imagen/i }))

      await chooseImage(png)

      expect(screen.getByRole('img', { name: /imagen seleccionada/i })).toBeInTheDocument()
    })
  })
})
