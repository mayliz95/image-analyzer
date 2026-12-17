import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AnalyzeButton from './AnalyzeButton'

describe('AnalyzeButton', () => {
  it('shows the "Analizar" action', () => {
    render(<AnalyzeButton />)

    expect(screen.getByRole('button', { name: 'Analizar' })).toBeEnabled()
  })

  it('can be disabled, for example while there is no image', () => {
    render(<AnalyzeButton disabled />)

    expect(screen.getByRole('button', { name: 'Analizar' })).toBeDisabled()
  })

  it('shows a loading state and cannot be pressed again while analyzing', () => {
    render(<AnalyzeButton loading />)

    const button = screen.getByRole('button', { name: /analizando/i })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })
})
