import { useState } from 'react'

import { enUS, zhCN } from 'date-fns/locale'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { DayPicker, type DateRange } from 'react-day-picker'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { Button } from './button'
import { Popover } from './popover'
import { controlTriggerClass } from './styles'

type Range = [Date, Date]

interface DraftRange {
  from?: Date
  to?: Date
}

export interface DateTimeRangePickerProps {
  value: Range | null
  onChange: (range: Range) => void
  onClear?: () => void
  placeholder?: string
  format?: 'datetime' | 'date'
  ariaLabel?: string
  disabled?: boolean
  id?: string
  className?: string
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

function buildPreset(daysAgo: number): Range {
  const endDay = startOfDay(new Date())
  const startDay = new Date(endDay)
  startDay.setDate(startDay.getDate() - daysAgo)
  return [mergeDateTime(startDay, '00:00', false), mergeDateTime(endDay, '23:59', true)]
}

export function DateTimeRangePicker({
  value,
  onChange,
  onClear,
  placeholder,
  format = 'datetime',
  ariaLabel,
  disabled = false,
  id,
  className,
}: DateTimeRangePickerProps) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const [rangeDraft, setRangeDraft] = useState<DraftRange>(() =>
    value ? { from: new Date(value[0]), to: new Date(value[1]) } : {},
  )
  const [startTime, setStartTime] = useState(() => (value ? timeValue(value[0]) : '00:00'))
  const [endTime, setEndTime] = useState(() => (value ? timeValue(value[1]) : '23:59'))
  const [month, setMonth] = useState(() => (value ? new Date(value[0]) : new Date()))

  const locale = i18n.language === 'en-US' ? enUS : zhCN

  function syncFromValue() {
    if (!value) {
      setRangeDraft({})
      setStartTime('00:00')
      setEndTime('23:59')
      setMonth(new Date())
      return
    }
    setRangeDraft({ from: new Date(value[0]), to: new Date(value[1]) })
    setStartTime(timeValue(value[0]))
    setEndTime(timeValue(value[1]))
    setMonth(new Date(value[0]))
  }

  function handleOpenChange(next: boolean) {
    if (disabled) return
    if (next) syncFromValue()
    setOpen(next)
  }

  function handleSelect(selected: DateRange | undefined) {
    if (!selected?.from) {
      setRangeDraft({})
      return
    }
    setRangeDraft({ from: selected.from, to: selected.to })
  }

  function applyPreset(range: Range) {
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

  const presets: Array<{ key: string; label: string; range: Range }> = [
    { key: 'today', label: t('common.dateRange.today'), range: buildPreset(0) },
    { key: 'yesterday', label: t('common.dateRange.yesterday'), range: buildPreset(1) },
    { key: 'last7', label: t('common.dateRange.last7Days'), range: buildPreset(6) },
    { key: 'last30', label: t('common.dateRange.last30Days'), range: buildPreset(29) },
  ]

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChange}
      className="w-auto p-0"
      trigger={
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-label={ariaLabel ?? t('common.dateRange.label')}
          className={cn(
            controlTriggerClass,
            'w-80 justify-start gap-2 disabled:cursor-not-allowed',
            className,
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
          <span
            className={cn(
              'min-w-0 flex-1 truncate text-left text-sm tabular-nums',
              !value && 'text-fg-subtle',
            )}
          >
            {value
              ? format === 'date'
                ? `${formatDateOnly(value[0])} – ${formatDateOnly(value[1])}`
                : `${formatCompact(value[0])} – ${formatCompact(value[1])}`
              : (placeholder ?? t('common.dateRange.label'))}
          </span>
          <ChevronDown className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        </button>
      }
    >
      <div className="flex">
        <div className="flex w-28 flex-col gap-0.5 border-r border-border p-2">
          {presets.map((preset) => (
            <button
              key={preset.key}
              type="button"
              className="rounded-md px-2 py-1.5 text-left text-sm text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
              onClick={() => applyPreset(preset.range)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="p-3">
          <DayPicker
            mode="range"
            selected={rangeDraft.from ? { from: rangeDraft.from, to: rangeDraft.to } : undefined}
            onSelect={handleSelect}
            resetOnSelect
            month={month}
            onMonthChange={setMonth}
            weekStartsOn={1}
            showOutsideDays
            locale={locale}
          />
          <div className="mt-2 flex items-center gap-3 border-t border-border pt-3">
            <label className="flex flex-1 items-center gap-1.5 text-xs text-fg-muted">
              <span className="shrink-0">{t('common.dateRange.startTime')}</span>
              <input
                type="time"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                className="h-7 min-w-0 flex-1 rounded-md border border-border bg-surface px-1.5 text-xs text-fg outline-none"
              />
            </label>
            <label className="flex flex-1 items-center gap-1.5 text-xs text-fg-muted">
              <span className="shrink-0">{t('common.dateRange.endTime')}</span>
              <input
                type="time"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                className="h-7 min-w-0 flex-1 rounded-md border border-border bg-surface px-1.5 text-xs text-fg outline-none"
              />
            </label>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            {onClear && value && (
              <Button
                size="sm"
                variant="ghost"
                className="mr-auto"
                onClick={() => {
                  onClear()
                  setOpen(false)
                }}
              >
                {t('common.action.clear')}
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => setOpen(false)}>
              {t('common.action.cancel')}
            </Button>
            <Button size="sm" variant="primary" onClick={handleApply}>
              {t('common.action.apply')}
            </Button>
          </div>
        </div>
      </div>
    </Popover>
  )
}
