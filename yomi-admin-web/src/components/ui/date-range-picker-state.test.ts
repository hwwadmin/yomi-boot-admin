import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import {
  buildRangePreset,
  formatDateRange,
  normalizeTimeInput,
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

  it('normalizes time input formats', () => {
    expect(normalizeTimeInput('09:30')).toBe('09:30')
    expect(normalizeTimeInput('9:5')).toBe('09:05')
    expect(normalizeTimeInput('930')).toBe('09:30')
    expect(normalizeTimeInput('0930')).toBe('09:30')
    expect(normalizeTimeInput('9')).toBe('09:00')
    expect(normalizeTimeInput('24:00')).toBeNull()
    expect(normalizeTimeInput('09:60')).toBeNull()
    expect(normalizeTimeInput('')).toBeNull()
    expect(normalizeTimeInput('abc')).toBeNull()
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

  it('switches month when selecting a day in another month', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useDateRangePickerState({ value: null, onChange }))
    const picked = new Date(2027, 0, 3)

    act(() => result.current.handleSelect({ from: picked, to: undefined }))

    expect(result.current.month.getFullYear()).toBe(2027)
    expect(result.current.month.getMonth()).toBe(0)
    expect(result.current.month.getDate()).toBe(1)
  })

  it('applies single-day selection with full-day bounds', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useDateRangePickerState({ value: null, onChange }))
    const day = new Date(2026, 2, 5)

    act(() => result.current.handleSelect({ from: day, to: undefined }))
    act(() => result.current.handleApply())

    expect(onChange).toHaveBeenCalledTimes(1)
    const [start, end] = onChange.mock.calls[0]![0] as DateRangeValue
    expect(start.getHours()).toBe(0)
    expect(start.getSeconds()).toBe(0)
    expect(end.getHours()).toBe(23)
    expect(end.getSeconds()).toBe(59)
    expect(end.getMilliseconds()).toBe(999)
  })

  it('normalizes reversed start and end times on apply', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useDateRangePickerState({ value: null, onChange }))
    const day = new Date(2026, 2, 5)

    act(() => result.current.handleSelect({ from: day, to: day }))
    act(() => result.current.setStartTime('18:00'))
    act(() => result.current.setEndTime('08:00'))
    act(() => result.current.handleApply())

    expect(onChange).toHaveBeenCalledTimes(1)
    const [start, end] = onChange.mock.calls[0]![0] as DateRangeValue
    expect(start.getTime()).toBeLessThan(end.getTime())
    expect(start.getHours()).toBe(8)
    expect(start.getSeconds()).toBe(0)
    expect(start.getMilliseconds()).toBe(0)
    expect(end.getHours()).toBe(18)
    expect(end.getSeconds()).toBe(59)
    expect(end.getMilliseconds()).toBe(999)
    expect(result.current.open).toBe(false)
  })
})
