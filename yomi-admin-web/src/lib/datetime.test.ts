import { describe, expect, it } from 'vitest'

import { formatDateTime, todayRange } from '@/lib/datetime'

describe('datetime helpers', () => {
  it('formats local date time with padding', () => {
    const timestamp = new Date(2026, 0, 2, 3, 4, 5).getTime()
    expect(formatDateTime(timestamp)).toBe('2026-01-02 03:04:05')
  })

  it('returns dash for empty timestamps', () => {
    expect(formatDateTime(0)).toBe('-')
  })

  it('covers the whole local day', () => {
    const [start, end] = todayRange(new Date(2026, 5, 10, 15, 30))
    expect(start.getHours()).toBe(0)
    expect(start.getMinutes()).toBe(0)
    expect(start.getSeconds()).toBe(0)
    expect(start.getMilliseconds()).toBe(0)
    expect(end.getDate()).toBe(10)
    expect(end.getHours()).toBe(23)
    expect(end.getMinutes()).toBe(59)
    expect(end.getSeconds()).toBe(59)
    expect(end.getMilliseconds()).toBe(999)
  })
})
