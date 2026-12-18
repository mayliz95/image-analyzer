import { useEffect, useRef, useState } from 'react'
import './App.css'
import { analyzeImage } from './api/analyzeImage'
import { getMaxUploadSize } from './api/getMaxUploadSize'
import AnalyzeButton from './components/AnalyzeButton/AnalyzeButton'
import ImageUploader from './components/ImageUploader/ImageUploader'
import ResultsPanel from './components/ResultsPanel/ResultsPanel'
import type { Tag } from './types/analysis'
import { validateImage } from './utils/validateImage'

interface SelectedImage {
  file: File
  url: string
  name: string
}

type Analysis =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; tags: Tag[] }
  | { status: 'error'; message: string }

const UNEXPECTED_ERROR = 'Ocurrió un error inesperado. Inténtalo de nuevo.'

function App() {
  const [image, setImage] = useState<SelectedImage | null>(null)
  const [selectionError, setSelectionError] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<Analysis>({ status: 'idle' })
  // The backend decides the size limit; null means it is not known (yet).
  const [maxUploadSize, setMaxUploadSize] = useState<number | null>(null)
  const analysisRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    const request = new AbortController()
    getMaxUploadSize(request.signal).then((limit) => {
      if (!request.signal.aborted) {
        setMaxUploadSize(limit)
      }
    })
    return () => request.abort()
  }, [])

  // The preview is an object URL that keeps the file in memory until it is released.
  useEffect(() => {
    if (!image) {
      return
    }
    return () => URL.revokeObjectURL(image.url)
  }, [image])

  // Do not leave a request running when the page is closed.
  useEffect(() => () => analysisRequest.current?.abort(), [])

  function resetAnalysis() {
    analysisRequest.current?.abort()
    analysisRequest.current = null
    setAnalysis({ status: 'idle' })
  }

  function handleSelect(file: File) {
    const error = validateImage(file, maxUploadSize)
    resetAnalysis()
    setSelectionError(error)
    setImage(error ? null : { file, url: URL.createObjectURL(file), name: file.name })
  }

  function handleRemove() {
    resetAnalysis()
    setImage(null)
    setSelectionError(null)
  }

  async function handleAnalyze() {
    if (!image) {
      return
    }

    const request = new AbortController()
    analysisRequest.current = request
    setAnalysis({ status: 'loading' })

    try {
      const tags = await analyzeImage(image.file, request.signal)
      // The user removed or changed the image meanwhile: this answer is no longer wanted.
      if (request.signal.aborted) {
        return
      }
      setAnalysis({ status: 'success', tags })
    } catch (error) {
      if (request.signal.aborted) {
        return
      }
      setAnalysis({
        status: 'error',
        message: error instanceof Error ? error.message : UNEXPECTED_ERROR,
      })
    }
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
            maxSizeBytes={maxUploadSize}
            onSelect={handleSelect}
            onRemove={handleRemove}
          />
          <div className="app-actions">
            <AnalyzeButton
              disabled={!image || analysis.status === 'success'}
              loading={analysis.status === 'loading'}
              onClick={handleAnalyze}
            />
          </div>
          {analysis.status === 'error' && (
            <p className="app-error" role="alert">
              {analysis.message}
            </p>
          )}
        </div>
        <ResultsPanel tags={analysis.status === 'success' ? analysis.tags : null} />
      </main>
    </div>
  )
}

export default App
