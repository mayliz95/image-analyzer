import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Tag } from '../../types/analysis'
import ResultsPanel from './ResultsPanel'

const tags: Tag[] = [
  { label: 'Parque', confidence: 0.47 },
  { label: 'Perro', confidence: 0.98 },
  { label: 'Beagle', confidence: 0.912 },
]

describe('ResultsPanel', () => {
  it('tells the user where the tags will appear before analyzing anything', () => {
    render(<ResultsPanel tags={null} />)

    expect(screen.getByText(/aquí aparecerán las etiquetas/i)).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('lists every tag with its confidence as a percentage', () => {
    render(<ResultsPanel tags={tags} />)

    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(within(items[0]).getByText('98 %')).toBeInTheDocument()
    expect(within(items[1]).getByText('91 %')).toBeInTheDocument()
    expect(within(items[2]).getByText('47 %')).toBeInTheDocument()
  })

  it('orders the tags from highest to lowest confidence', () => {
    render(<ResultsPanel tags={tags} />)

    const labels = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(labels[0]).toContain('Perro')
    expect(labels[1]).toContain('Beagle')
    expect(labels[2]).toContain('Parque')
  })

  it('exposes each confidence as a meter for assistive technologies', () => {
    render(<ResultsPanel tags={tags} />)

    const meter = screen.getByRole('meter', { name: /confianza de perro/i })
    expect(meter).toHaveAttribute('aria-valuenow', '98')
    expect(meter).toHaveAttribute('aria-valuemin', '0')
    expect(meter).toHaveAttribute('aria-valuemax', '100')
  })

  it('says so when the image has no tags', () => {
    render(<ResultsPanel tags={[]} />)

    expect(screen.getByText(/no se encontraron etiquetas/i)).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
