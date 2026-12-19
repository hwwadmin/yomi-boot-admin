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
  const [hours = '0', minutes = '0'] = time.split(':')
  const next = new Date(day)
  next.setHours(Number(hours), Number(minutes), isEnd ? 59 : 0, isEnd ? 999 : 0)
  return next
}

function startOfDay(date: Date) {
  const next = new Date(date)
  next.setHours(0, 0, 0, 0)
  return next
}

export function formatDateRange(value: DateRangeValue | null, format: 'datetime' | 'date') {
  if (!value) return ''
  if (format === 'date') return `${formatDateOnly(value[0])} – ${formatDateOnly(value[1])}`
  return `${formatCompact(value[0])} – ${formatCompact(value[1])}`
}

export function buildRangePreset(daysAgo: number): DateRangeValue {
  const endDay = startOfDay(new Date())
  const startDay = new Date(endDay)
  startDay.setDate(startDay.getDate() - daysAgo)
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
  const [month, setMonth] = useState(() => (value ? new Date(value[0]) : new Date()))
  const [syncedValue, setSyncedValue] = useState(value)

  function syncFrom(nextValue: DateRangeValue | null) {
    if (!nextValue) {
      setRangeDraft({})
      setStartTime('00:00')
      setEndTime('23:59')
      setMonth(new Date())
      return
    }
    setRangeDraft({ from: new Date(nextValue[0]), to: new Date(nextValue[1]) })
    setStartTime(timeValue(nextValue[0]))
    setEndTime(timeValue(nextValue[1]))
    setMonth(new Date(nextValue[0]))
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
  }

  function applyPreset(range: DateRangeValue) {
    setRangeDraft({ from: range[0], to: range[1] })
    setStartTime(timeValue(range[0]))
    setEndTime(timeValue(range[1]))
    setMonth(new Date(range[0]))
  }

  function handleApply() {
    if (!rangeDraft.from) return
    const endDay = rangeDraft.to ?? rangeDraft.from
    let start = mergeDateTime(rangeDraft.from, startTime, false)
    let end = mergeDateTime(endDay, endTime, true)
    if (start.getTime() > end.getTime()) {
      ;[start, end] = [end, start]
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
    applyPreset,
    handleApply,
    close: () => setOpen(false),
  }
}
