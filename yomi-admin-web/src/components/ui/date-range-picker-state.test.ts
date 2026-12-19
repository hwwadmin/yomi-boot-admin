import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import {
  buildRangePreset,
  formatDateRange,
  useDateRangePickerState,
  type DateRangeValue,
} from './date-range-picker-state'

describe('date-range-picker-state', () => {
  it('formats ranges and builds preset boundaries', () => {
    const start = new Date(2026, 0, 1, 9, 5)
    const end = new Date(2026, 0, 2, 18, 30)
    expect(formatDateRange([start, end], 'datetime')).toBe('2026-01-01 09:05 – 2026-01-02 18:30')
    expect(formatDateRange([start, end], 'date')).toBe('2026-01-01 – 2026-01-02')
    expect(formatDateRange(null, 'date')).toBe('')

    const [todayStart, todayEnd] = buildRangePreset(0)
    expect(todayStart.getHours()).toBe(0)
    expect(todayStart.getMinutes()).toBe(0)
    expect(todayEnd.getHours()).toBe(23)
    expect(todayEnd.getMinutes()).toBe(59)
  })

  it('syncs external value while open', () => {
    const onChange = vi.fn()
    const first: DateRangeValue = [new Date(2026, 0, 1), new Date(2026, 0, 2)]
    const next: DateRangeValue = [new Date(2026, 1, 1), new Date(2026, 1, 2)]
    const { result, rerender } = renderHook(
      ({ value }) => useDateRangePickerState({ value, onChange }),
      { initialProps: { value: first } },
    )

    act(() => result.current.handleOpenChange(true))
    expect(result.current.open).toBe(true)
    rerender({ value: next })
    expect(result.current.rangeDraft.from?.getMonth()).toBe(1)
    expect(result.current.rangeDraft.to?.getMonth()).toBe(1)
  })

  it('normalizes reversed start and end times on apply', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useDateRangePickerState({ value: null, onChange }))
    const day = new Date(2026, 2, 5)

    act(() => result.current.applyPreset([day, day]))
    act(() => result.current.setStartTime('18:00'))
    act(() => result.current.setEndTime('08:00'))
    act(() => result.current.handleApply())

    expect(onChange).toHaveBeenCalledTimes(1)
    const [start, end] = onChange.mock.calls[0]![0] as DateRangeValue
    expect(start.getTime()).toBeLessThan(end.getTime())
    expect(result.current.open).toBe(false)
  })
})
