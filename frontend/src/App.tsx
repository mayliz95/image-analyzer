import { useEffect, useState } from 'react'
import './App.css'
import AnalyzeButton from './components/AnalyzeButton/AnalyzeButton'
import ImageUploader from './components/ImageUploader/ImageUploader'
import ResultsPanel from './components/ResultsPanel/ResultsPanel'
import { validateImage } from './utils/validateImage'

interface SelectedImage {
  url: string
  name: string
}

function App() {
  const [image, setImage] = useState<SelectedImage | null>(null)
  const [selectionError, setSelectionError] = useState<string | null>(null)

  // The preview is an object URL that keeps the file in memory until it is released.
  useEffect(() => {
    if (!image) {
      return
    }
    return () => URL.revokeObjectURL(image.url)
  }, [image])

  function handleSelect(file: File) {
    const error = validateImage(file)
    setSelectionError(error)
    setImage(error ? null : { url: URL.createObjectURL(file), name: file.name })
  }

  function handleRemove() {
    setImage(null)
    setSelectionError(null)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Analizador de imágenes</h1>
        <p>Sube una imagen y descubre qué contiene.</p>
      </header>
      <main className="workspace">
        <div className="workspace-image">
          <ImageUploader
            image={image ?? undefined}
            error={selectionError}
            onSelect={handleSelect}
            onRemove={handleRemove}
          />
          <div className="app-actions">
            <AnalyzeButton disabled={!image} />
          </div>
        </div>
        <ResultsPanel tags={null} />
      </main>
    </div>
  )
}

export default App
