import './ImageUploader.css'

interface SelectedImage {
  url: string
  name: string
}

interface ImageUploaderProps {
  image?: SelectedImage
  onRemove?: () => void
}

function ImageUploader({ image, onRemove }: ImageUploaderProps) {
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

  return (
    <div className="uploader">
      <input
        id="image-input"
        className="uploader-input"
        type="file"
        accept="image/jpeg,image/png"
      />
      <label htmlFor="image-input" className="uploader-drop">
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
        <span className="uploader-title">Elige una imagen</span>
        <span className="uploader-hint">Formatos JPG o PNG, hasta 5 MB</span>
      </label>
    </div>
  )
}

export default ImageUploader
