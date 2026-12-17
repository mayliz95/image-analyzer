import './AnalyzeButton.css'

interface AnalyzeButtonProps {
  disabled?: boolean
  loading?: boolean
  onClick?: () => void
}

function AnalyzeButton({ disabled = false, loading = false, onClick }: AnalyzeButtonProps) {
  return (
    <button
      type="button"
      className="analyze-button"
      disabled={disabled || loading}
      aria-busy={loading}
      onClick={onClick}
    >
      {loading && <span className="analyze-spinner" aria-hidden="true" />}
      {loading ? 'Analizando…' : 'Analizar'}
    </button>
  )
}

export default AnalyzeButton
