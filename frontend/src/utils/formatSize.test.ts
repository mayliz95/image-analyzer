import { describe, expect, it } from 'vitest'
import { formatSize } from './formatSize'

describe('formatSize', () => {
  it('writes whole megabytes without decimals', () => {
    expect(formatSize(5 * 1024 * 1024)).toBe('5 MB')
    expect(formatSize(10 * 1024 * 1024)).toBe('10 MB')
  })

  it('keeps one decimal for fractions of a megabyte', () => {
    expect(formatSize(2.5 * 1024 * 1024)).toBe('2.5 MB')
  })
})
