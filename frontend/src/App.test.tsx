import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { analyzeImage } from './api/analyzeImage'
import { getMaxUploadSize } from './api/getMaxUploadSize'
import type { Tag } from './types/analysis'

vi.mock('./api/analyzeImage')
vi.mock('./api/getMaxUploadSize')

const MB = 1024 * 1024

const png = new File(['image'], 'perro.png', { type: 'image/png' })
const gif = new File(['image'], 'animacion.gif', { type: 'image/gif' })
const tags: Tag[] = [
  { label: 'Parque', confidence: 0.47 },
  { label: 'Perro', confidence: 0.98 },
]

// A promise that the test resolves or rejects by hand, to look at the app while it waits.
function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

// The browser's "accept" filter is bypassed so that the app's own validation can be tested.
const user = userEvent.setup({ applyAccept: false })

function imageOfSize(size: number) {
  const file = new File(['image'], 'enorme.png', { type: 'image/png' })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

function chooseImage(file: File) {
  return user.upload(screen.getByLabelText(/elige o arrastra una imagen/i), file)
}

describe('App', () => {
  beforeEach(() => {
    // jsdom does not implement object URLs.
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
    vi.mocked(analyzeImage).mockReset()
    vi.mocked(getMaxUploadSize).mockReset()
    vi.mocked(getMaxUploadSize).mockResolvedValue(5 * MB)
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

  it('tells the user the size limit published by the server', async () => {
    vi.mocked(getMaxUploadSize).mockResolvedValue(8 * MB)
    render(<App />)

    expect(await screen.findByText('Formatos JPG o PNG, hasta 8 MB')).toBeInTheDocument()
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

    it('shows the size error for an image above the limit given by the server', async () => {
      vi.mocked(getMaxUploadSize).mockResolvedValue(2 * MB)
      render(<App />)
      await screen.findByText(/hasta 2 mb/i)

      await chooseImage(imageOfSize(3 * MB))

      expect(screen.getByRole('alert')).toHaveTextContent(
        'La imagen es demasiado grande. El tamaño máximo es 2 MB.',
      )
    })

    it('leaves the size check to the server when its limit could not be read', async () => {
      vi.mocked(getMaxUploadSize).mockResolvedValue(null)
      render(<App />)
      await screen.findByText('Formatos JPG o PNG')

      await chooseImage(imageOfSize(50 * MB))

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByRole('img', { name: /imagen seleccionada/i })).toBeInTheDocument()
    })

    it('clears the error once a valid image is chosen', async () => {
      render(<App />)
      await chooseImage(gif)

      await chooseImage(png)

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByRole('img', { name: /imagen seleccionada/i })).toBeInTheDocument()
    })
  })

  describe('analyzing the image', () => {
    it('sends the chosen file to be analyzed', async () => {
      vi.mocked(analyzeImage).mockResolvedValue(tags)
      render(<App />)
      await chooseImage(png)

      await user.click(screen.getByRole('button', { name: 'Analizar' }))

      expect(analyzeImage).toHaveBeenCalledTimes(1)
      expect(vi.mocked(analyzeImage).mock.calls[0][0]).toBe(png)
    })

    it('shows the loading state while it waits for the answer', async () => {
      const pending = deferred<Tag[]>()
      vi.mocked(analyzeImage).mockReturnValue(pending.promise)
      render(<App />)
      await chooseImage(png)

      await user.click(screen.getByRole('button', { name: 'Analizar' }))

      const button = screen.getByRole('button', { name: /analizando/i })
      expect(button).toBeDisabled()
      expect(button).toHaveAttribute('aria-busy', 'true')
    })

    it('shows the tags of the answer', async () => {
      vi.mocked(analyzeImage).mockResolvedValue(tags)
      render(<App />)
      await chooseImage(png)

      await user.click(screen.getByRole('button', { name: 'Analizar' }))

      expect(await screen.findByText('98 %')).toBeInTheDocument()
      expect(screen.getByText('Perro')).toBeInTheDocument()
      expect(screen.getByText('Parque')).toBeInTheDocument()
      expect(screen.queryByText(/aquí aparecerán las etiquetas/i)).not.toBeInTheDocument()
    })

    it('blocks the button once the image has been analyzed', async () => {
      vi.mocked(analyzeImage).mockResolvedValue(tags)
      render(<App />)
      await chooseImage(png)

      await user.click(screen.getByRole('button', { name: 'Analizar' }))

      await screen.findByText('98 %')
      expect(screen.getByRole('button', { name: 'Analizar' })).toBeDisabled()
    })

    it('says so when the image has no tags', async () => {
      vi.mocked(analyzeImage).mockResolvedValue([])
      render(<App />)
      await chooseImage(png)

      await user.click(screen.getByRole('button', { name: 'Analizar' }))

      expect(await screen.findByText(/no se encontraron etiquetas/i)).toBeInTheDocument()
    })

    it('shows the error and lets the user try again', async () => {
      vi.mocked(analyzeImage).mockRejectedValueOnce(new Error('El servicio no está disponible.'))
      vi.mocked(analyzeImage).mockResolvedValueOnce(tags)
      render(<App />)
      await chooseImage(png)

      await user.click(screen.getByRole('button', { name: 'Analizar' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('El servicio no está disponible.')
      expect(screen.getByRole('button', { name: 'Analizar' })).toBeEnabled()
      expect(screen.getByRole('img', { name: /imagen seleccionada/i })).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Analizar' }))

      expect(await screen.findByText('98 %')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('shows a generic message when the failure has no explanation', async () => {
      vi.mocked(analyzeImage).mockRejectedValue('boom')
      render(<App />)
      await chooseImage(png)

      await user.click(screen.getByRole('button', { name: 'Analizar' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Ocurrió un error inesperado. Inténtalo de nuevo.',
      )
    })
  })

  describe('removing the image', () => {
    it('clears the tags of the previous analysis', async () => {
      vi.mocked(analyzeImage).mockResolvedValue(tags)
      render(<App />)
      await chooseImage(png)
      await user.click(screen.getByRole('button', { name: 'Analizar' }))
      await screen.findByText('98 %')

      await user.click(screen.getByRole('button', { name: /quitar imagen/i }))

      expect(screen.queryByText('98 %')).not.toBeInTheDocument()
      expect(screen.getByText(/aquí aparecerán las etiquetas/i)).toBeInTheDocument()
    })

    it('clears the error of the previous analysis', async () => {
      vi.mocked(analyzeImage).mockRejectedValue(new Error('Falló.'))
      render(<App />)
      await chooseImage(png)
      await user.click(screen.getByRole('button', { name: 'Analizar' }))
      await screen.findByRole('alert')

      await user.click(screen.getByRole('button', { name: /quitar imagen/i }))

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('cancels the analysis in progress and ignores its late answer', async () => {
      const pending = deferred<Tag[]>()
      vi.mocked(analyzeImage).mockReturnValue(pending.promise)
      render(<App />)
      await chooseImage(png)
      await user.click(screen.getByRole('button', { name: 'Analizar' }))
      const signal = vi.mocked(analyzeImage).mock.calls[0][1]

      await user.click(screen.getByRole('button', { name: /quitar imagen/i }))
      pending.resolve(tags)

      expect(signal?.aborted).toBe(true)
      await vi.waitFor(() => {
        expect(screen.queryByText('98 %')).not.toBeInTheDocument()
      })
      expect(screen.getByText(/aquí aparecerán las etiquetas/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Analizar' })).toBeDisabled()
    })

    it('ignores the error of an analysis that was cancelled', async () => {
      const pending = deferred<Tag[]>()
      vi.mocked(analyzeImage).mockReturnValue(pending.promise)
      render(<App />)
      await chooseImage(png)
      await user.click(screen.getByRole('button', { name: 'Analizar' }))

      await user.click(screen.getByRole('button', { name: /quitar imagen/i }))
      pending.reject(new DOMException('The operation was aborted.', 'AbortError'))

      await vi.waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })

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
