import './AnalyzeButton.css'

interface AnalyzeButtonProps {
  disabled?: boolean
  loading?: boolean
}

function AnalyzeButton({ disabled = false, loading = false }: AnalyzeButtonProps) {
  return (
    <button
      type="button"
      className="analyze-button"
      disabled={disabled || loading}
      aria-busy={loading}
    >
      {loading && <span className="analyze-spinner" aria-hidden="true" />}
      {loading ? 'Analizando…' : 'Analizar'}
    </button>
  )
}

export default AnalyzeButton
