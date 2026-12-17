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

  it('lets the user choose an image', () => {
    render(<App />)

    expect(screen.getByLabelText(/elige una imagen/i)).toBeInTheDocument()
  })

  it('shows the analyze button disabled until there is an image', () => {
    render(<App />)

    expect(screen.getByRole('button', { name: 'Analizar' })).toBeDisabled()
  })

  it('tells the user where the tags will appear before analyzing anything', () => {
    render(<App />)

    expect(screen.getByText(/aquí aparecerán las etiquetas/i)).toBeInTheDocument()
  })
})
