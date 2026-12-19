import { describe, expect, it } from 'vitest'

import { cn } from './utils'

describe('theme utilities', () => {
  it('keeps custom font sizes independent from text colors', () => {
    expect(cn('text-sm text-fg', 'text-caption')).toBe('text-fg text-caption')
    expect(cn('text-label text-fg', 'text-dialog text-fg-muted')).toBe('text-dialog text-fg-muted')
  })

  it('allows components to override the theme defaults', () => {
    expect(
      cn('rounded-control max-w-dialog font-medium', 'rounded-lg max-w-detail font-heading'),
    ).toBe('rounded-lg max-w-detail font-heading')
  })
})
