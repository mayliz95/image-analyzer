import type { Tag } from '../../types/analysis'
import './ResultsPanel.css'

interface ResultsPanelProps {
  // null means that nothing has been analyzed yet.
  tags: Tag[] | null
}

function ResultsPanel({ tags }: ResultsPanelProps) {
  return (
    <section className="results" aria-labelledby="results-title" aria-live="polite">
      <h2 id="results-title" className="results-title">
        Etiquetas
      </h2>
      <ResultsContent tags={tags} />
    </section>
  )
}

function ResultsContent({ tags }: ResultsPanelProps) {
  if (tags === null) {
    return <p className="results-message">Aquí aparecerán las etiquetas de tu imagen.</p>
  }

  if (tags.length === 0) {
    return <p className="results-message">No se encontraron etiquetas para esta imagen.</p>
  }

  const sortedTags = [...tags].sort((a, b) => b.confidence - a.confidence)

  return (
    <ul className="tag-list">
      {sortedTags.map(({ label, confidence }) => {
        const percentage = Math.round(confidence * 100)
        return (
          <li key={label} className="tag">
            <div className="tag-header">
              <span className="tag-label">{label}</span>
              <span className="tag-percentage">{percentage} %</span>
            </div>
            <div
              className="tag-meter"
              role="meter"
              aria-label={`Confianza de ${label}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percentage}
            >
              <div className="tag-meter-fill" style={{ width: `${percentage}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export default ResultsPanel
