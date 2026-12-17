import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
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
})
