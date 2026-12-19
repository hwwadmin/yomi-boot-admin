import { enUS, zhCN } from 'date-fns/locale'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

import { Button } from './button'
import { Popover } from './popover'
import {
  buildRangePreset,
  formatDateRange,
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
    applyPreset,
    handleApply,
    close,
  } = useDateRangePickerState({ value, disabled, onChange })

  const locale = i18n.language === 'en-US' ? enUS : zhCN

  const presets: Array<{ key: string; label: string; range: DateRangeValue }> = [
    { key: 'today', label: t('common.dateRange.today'), range: buildRangePreset(0) },
    { key: 'yesterday', label: t('common.dateRange.yesterday'), range: buildRangePreset(1) },
    { key: 'last7', label: t('common.dateRange.last7Days'), range: buildRangePreset(6) },
    { key: 'last30', label: t('common.dateRange.last30Days'), range: buildRangePreset(29) },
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
            {value ? formatDateRange(value, format) : (placeholder ?? t('common.dateRange.label'))}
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
                  close()
                }}
              >
                {t('common.action.clear')}
              </Button>
            )}
            <Button size="sm" variant="secondary" onClick={() => close()}>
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
