import { enUS, zhCN } from 'date-fns/locale'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { DayPicker, type DateRange } from 'react-day-picker'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { Button } from './button'
import { Popover } from './popover'
import {
  buildRangePreset,
  formatDateRange,
  normalizeTimeInput,
  useDateRangePickerState,
  type DateRangeValue,
} from './date-range-picker-state'
import { controlTriggerClass } from './styles'

export interface DateTimeRangePickerProps {
  value: DateRangeValue | null
  onChange: (range: DateRangeValue) => void
  onClear?: () => void
  placeholder?: string
  format?: 'datetime' | 'date'
  ariaLabel?: string
  disabled?: boolean
  id?: string
  className?: string
}

function buildPreviewRange(from: Date, hover: Date): DateRange {
  const fromDay = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()
  const hoverDay = new Date(hover.getFullYear(), hover.getMonth(), hover.getDate()).getTime()
  return fromDay <= hoverDay ? { from, to: hover } : { from: hover, to: from }
}

interface TimeFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
}

function TimeField({ label, value, onChange }: TimeFieldProps) {
  const [draft, setDraft] = useState(value)
  const [syncedValue, setSyncedValue] = useState(value)

  if (value !== syncedValue) {
    setSyncedValue(value)
    setDraft(value)
  }

  function commit() {
    const normalized = normalizeTimeInput(draft)
    if (!normalized) {
      setDraft(value)
      return
    }
    setDraft(normalized)
    if (normalized !== value) onChange(normalized)
  }

  return (
    <label className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-fg-muted">
      <span className="shrink-0">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="00:00"
        maxLength={5}
        value={draft}
        onChange={(event) => setDraft(event.target.value.replace(/[^\d:]/g, ''))}
        onBlur={commit}
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.currentTarget.blur()
          }
        }}
        className="h-8 w-16 rounded-lg border border-input-border bg-input px-1.5 text-center text-xs text-fg tabular-nums transition-colors outline-none hover:border-border-strong"
      />
    </label>
  )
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
  const {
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
    close,
  } = useDateRangePickerState({ value, disabled, onChange })
  const [hoverDate, setHoverDate] = useState<Date | null>(null)

  const locale = i18n.language === 'en-US' ? enUS : zhCN
  const label = ariaLabel ?? t('common.dateRange.label')

  const presets: Array<{ key: string; label: string; range: DateRangeValue }> = [
    { key: 'today', label: t('common.dateRange.today'), range: buildRangePreset(0) },
    { key: 'yesterday', label: t('common.dateRange.yesterday'), range: buildRangePreset(1, 1) },
    { key: 'last7', label: t('common.dateRange.last7Days'), range: buildRangePreset(6) },
    { key: 'last30', label: t('common.dateRange.last30Days'), range: buildRangePreset(29) },
  ]

  const preview =
    rangeDraft.from && !rangeDraft.to && hoverDate
      ? buildPreviewRange(rangeDraft.from, hoverDate)
      : undefined
  const modifiers = {
    preview,
    preview_hover: preview && hoverDate ? hoverDate : undefined,
    draft_start: rangeDraft.from && !rangeDraft.to ? rangeDraft.from : undefined,
  }

  function handleOpenChangeWithReset(next: boolean) {
    setHoverDate(null)
    handleOpenChange(next)
  }

  function handleSelectWithReset(selected: DateRange | undefined) {
    setHoverDate(null)
    handleSelect(selected)
  }

  function handleMonthChange(nextMonth: Date) {
    setHoverDate(null)
    setMonth(nextMonth)
  }

  function handlePreset(range: DateRangeValue) {
    onChange(range)
    close()
  }

  function isActivePreset(range: DateRangeValue) {
    return (
      value !== null &&
      value[0].getTime() === range[0].getTime() &&
      value[1].getTime() === range[1].getTime()
    )
  }

  return (
    <Popover
      open={open}
      onOpenChange={handleOpenChangeWithReset}
      ariaLabel={label}
      className="w-auto p-0"
      trigger={
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-label={label}
          className={cn(
            controlTriggerClass,
            'w-80 justify-start gap-2 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-muted',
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
            {value ? formatDateRange(value, format) : (placeholder ?? t('common.dateRange.label'))}
          </span>
          <ChevronDown className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
        </button>
      }
    >
      <div className="flex">
        <div className="flex w-28 shrink-0 flex-col gap-0.5 border-r border-border p-2">
          <span className="px-2 pt-1 pb-1.5 text-xs font-medium text-fg-subtle">
            {t('common.dateRange.quickSelect')}
          </span>
          {presets.map((preset) => (
            <button
              key={preset.key}
              type="button"
              className={cn(
                'rounded-lg px-2 py-1.5 text-left text-sm transition-colors',
                isActivePreset(preset.range)
                  ? 'bg-primary-soft font-medium text-primary-text'
                  : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
              )}
              onClick={() => handlePreset(preset.range)}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="p-3">
          <div onMouseLeave={() => setHoverDate(null)}>
            <DayPicker
              mode="range"
              selected={rangeDraft.from ? { from: rangeDraft.from, to: rangeDraft.to } : undefined}
              onSelect={handleSelectWithReset}
              onDayMouseEnter={(day) => setHoverDate(day)}
              modifiers={modifiers}
              modifiersClassNames={{
                preview: 'rdp-preview',
                preview_hover: 'rdp-preview-hover',
                draft_start: 'rdp-draft-start',
              }}
              resetOnSelect
              month={month}
              onMonthChange={handleMonthChange}
              weekStartsOn={1}
              showOutsideDays
              locale={locale}
              labels={{
                labelPrevious: () => t('common.dateRange.previousMonth'),
                labelNext: () => t('common.dateRange.nextMonth'),
              }}
            />
          </div>
          {format === 'datetime' && (
            <div className="mt-3 flex items-center gap-3 border-t border-border pt-3">
              <TimeField
                label={t('common.dateRange.startTime')}
                value={startTime}
                onChange={setStartTime}
              />
              <TimeField
                label={t('common.dateRange.endTime')}
                value={endTime}
                onChange={setEndTime}
              />
            </div>
          )}
          <div className="mt-3 flex items-center justify-end gap-2">
            {onClear && value && (
              <Button
                size="sm"
                variant="ghost"
                className="mr-auto"
                onClick={() => {
                  onClear()
                  close()
                }}
              >
                {t('common.action.clear')}
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => close()}>
              {t('common.action.cancel')}
            </Button>
            <Button size="sm" variant="primary" onClick={handleApply} disabled={!rangeDraft.from}>
              {t('common.action.apply')}
            </Button>
          </div>
        </div>
      </div>
    </Popover>
  )
}
