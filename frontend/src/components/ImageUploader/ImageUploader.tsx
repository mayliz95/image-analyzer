import { type ChangeEvent, type DragEvent, useState } from 'react'
import { formatSize } from '../../utils/formatSize'
import './ImageUploader.css'

interface SelectedImage {
  url: string
  name: string
}

interface ImageUploaderProps {
  image?: SelectedImage
  error?: string | null
  /** Largest image the server accepts; the hint omits it while it is not known. */
  maxSizeBytes?: number | null
  onSelect?: (file: File) => void
  onRemove?: () => void
}

function ImageUploader({ image, error, maxSizeBytes, onSelect, onRemove }: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)

  if (image) {
    return (
      <figure className="uploader-preview">
        <img className="uploader-preview-image" src={image.url} alt="Imagen seleccionada" />
        <figcaption className="uploader-preview-name">{image.name}</figcaption>
        <button
          type="button"
          className="uploader-remove"
          aria-label="Quitar imagen"
          onClick={onRemove}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </figure>
    )
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      onSelect?.(file)
    }
    // Lets the user choose the same file again, for example after an error.
    event.target.value = ''
  }

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    // Without this the browser does not allow dropping on the area.
    event.preventDefault()
    setIsDragging(true)
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files[0]
    if (file) {
      onSelect?.(file)
    }
  }

  return (
    <div className="uploader">
      <input
        id="image-input"
        className="uploader-input"
        type="file"
        accept="image/jpeg,image/png"
        onChange={handleChange}
      />
      <label
        htmlFor="image-input"
        className={isDragging ? 'uploader-drop is-dragging' : 'uploader-drop'}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        <svg
          className="uploader-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <circle cx="9" cy="9" r="1.8" />
          <path d="m21 16-5-5-8 8" />
        </svg>
        <span className="uploader-title">Elige o arrastra una imagen</span>
        <span className="uploader-hint">
          {maxSizeBytes ? `Formatos JPG o PNG, hasta ${formatSize(maxSizeBytes)}` : 'Formatos JPG o PNG'}
        </span>
      </label>
      {error && (
        <p className="uploader-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default ImageUploader
