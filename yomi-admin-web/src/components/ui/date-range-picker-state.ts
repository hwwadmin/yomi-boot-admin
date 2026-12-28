import { useState } from 'react'
import type { DateRange } from 'react-day-picker'

export type DateRangeValue = [Date, Date]

export interface DraftRange {
  from?: Date
  to?: Date
}

const pad = (value: number) => String(value).padStart(2, '0')

function formatCompact(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function formatDateOnly(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function timeValue(date: Date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function mergeDateTime(day: Date, time: string, isEnd: boolean) {
  const [rawHours, rawMinutes] = time.split(':')
  const hours = Number(rawHours) || 0
  const minutes = Number(rawMinutes) || 0
  const next = new Date(day)
  next.setHours(hours, minutes, isEnd ? 59 : 0, isEnd ? 999 : 0)
  return next
}

function startOfDay(date: Date) {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

/** 解析 HH:mm 输入，支持 09:30 / 9:30 / 0930 / 930 等写法 */
export function normalizeTimeInput(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null

  let hours: number
  let minutes: number
  const withColon = value.match(/^(\d{1,2}):(\d{1,2})$/)
  if (withColon) {
    hours = Number(withColon[1])
    minutes = Number(withColon[2])
  } else if (/^\d{1,4}$/.test(value)) {
    const minutePart = value.length >= 3 ? value.slice(-2) : '0'
    const hourPart = value.length >= 3 ? value.slice(0, -2) : value
    hours = Number(hourPart)
    minutes = Number(minutePart)
  } else {
    return null
  }

  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return `${pad(hours)}:${pad(minutes)}`
}

export function formatDateRange(value: DateRangeValue | null, format: 'datetime' | 'date') {
  if (!value) return ''
  if (format === 'date') return `${formatDateOnly(value[0])} – ${formatDateOnly(value[1])}`
  return `${formatCompact(value[0])} – ${formatCompact(value[1])}`
}

export function buildRangePreset(startDaysAgo: number, endDaysAgo = 0): DateRangeValue {
  const endDay = startOfDay(new Date())
  const startDay = new Date(endDay)
  startDay.setDate(startDay.getDate() - startDaysAgo)
  endDay.setDate(endDay.getDate() - endDaysAgo)
  return [mergeDateTime(startDay, '00:00', false), mergeDateTime(endDay, '23:59', true)]
}

interface UseDateRangePickerStateOptions {
  value: DateRangeValue | null
  disabled?: boolean
  onChange: (range: DateRangeValue) => void
}

export function useDateRangePickerState({
  value,
  disabled = false,
  onChange,
}: UseDateRangePickerStateOptions) {
  const [open, setOpen] = useState(false)
  const [rangeDraft, setRangeDraft] = useState<DraftRange>(() =>
    value ? { from: new Date(value[0]), to: new Date(value[1]) } : {},
  )
  const [startTime, setStartTime] = useState(() => (value ? timeValue(value[0]) : '00:00'))
  const [endTime, setEndTime] = useState(() => (value ? timeValue(value[1]) : '23:59'))
  const [month, setMonth] = useState(() => startOfMonth(value ? value[0] : new Date()))
  const [syncedValue, setSyncedValue] = useState(value)

  function syncFrom(nextValue: DateRangeValue | null) {
    if (!nextValue) {
      setRangeDraft({})
      setStartTime('00:00')
      setEndTime('23:59')
      setMonth(startOfMonth(new Date()))
      return
    }
    setRangeDraft({ from: new Date(nextValue[0]), to: new Date(nextValue[1]) })
    setStartTime(timeValue(nextValue[0]))
    setEndTime(timeValue(nextValue[1]))
    setMonth(startOfMonth(nextValue[0]))
  }

  // 打开期间外部 value 变化时同步草稿状态
  if (value !== syncedValue) {
    setSyncedValue(value)
    if (open) syncFrom(value)
  }

  function handleOpenChange(next: boolean) {
    if (disabled) return
    if (next) syncFrom(value)
    setOpen(next)
  }

  function handleSelect(selected: DateRange | undefined) {
    if (!selected?.from) {
      setRangeDraft({})
      return
    }
    setRangeDraft({ from: selected.from, to: selected.to })
    setMonth(startOfMonth(selected.to ?? selected.from))
  }

  function handleApply() {
    if (!rangeDraft.from) return
    const endDay = rangeDraft.to ?? rangeDraft.from
    let start = mergeDateTime(rangeDraft.from, startTime, false)
    let end = mergeDateTime(endDay, endTime, true)
    if (start.getTime() > end.getTime()) {
      start = mergeDateTime(rangeDraft.from, endTime, false)
      end = mergeDateTime(endDay, startTime, true)
    }
    onChange([start, end])
    setOpen(false)
  }

  return {
    open,
    rangeDraft,
    startTime,
    endTime,
    month,
    setStartTime,
    setEndTime,
    setMonth,
    handleOpenChange,
    handleSelect,
    handleApply,
    close: () => setOpen(false),
  }
}
