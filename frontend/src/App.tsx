import './App.css'
import AnalyzeButton from './components/AnalyzeButton/AnalyzeButton'
import ImageUploader from './components/ImageUploader/ImageUploader'
import ResultsPanel from './components/ResultsPanel/ResultsPanel'

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Analizador de imágenes</h1>
        <p>Sube una imagen y descubre qué contiene.</p>
      </header>
      <main className="workspace">
        <div className="workspace-image">
          <ImageUploader />
          <div className="app-actions">
            <AnalyzeButton disabled />
          </div>
        </div>
        <ResultsPanel tags={null} />
      </main>
    </div>
  )
}

export default App
