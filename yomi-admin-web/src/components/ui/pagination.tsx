import { useState } from 'react'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { PAGE_SIZE_OPTIONS } from '@/lib/listParsers'
import { cn } from '@/lib/utils'

import { IconButton } from './button'
import { Select } from './select'

export interface PaginationProps {
  total: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

function getPageItems(current: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }
  const pages = new Set<number>([1, totalPages, current - 1, current, current + 1])
  const sorted = [...pages].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b)
  const items: Array<number | 'ellipsis'> = []
  let previous = 0
  for (const page of sorted) {
    if (previous !== 0 && page - previous > 1) items.push('ellipsis')
    items.push(page)
    previous = page
  }
  return items
}

export function Pagination({
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const { t } = useTranslation()
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), totalPages)
  const items = getPageItems(current, totalPages)
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1
  const to = Math.min(total, current * pageSize)
  const summary =
    total === 0
      ? t('common.pagination.total', { total })
      : t('common.pagination.range', { from, to, total })
  const pageSizeOptions = PAGE_SIZE_OPTIONS.map((size) => ({
    value: String(size),
    label: t('common.pagination.pageSize', { size }),
  }))
  const [jumpValue, setJumpValue] = useState('')
  const [prevPage, setPrevPage] = useState(page)

  if (page !== prevPage) {
    setPrevPage(page)
    setJumpValue('')
  }

  function handleJump() {
    const next = Number(jumpValue)
    if (!Number.isInteger(next) || next < 1 || next > totalPages) {
      setJumpValue('')
      return
    }
    onPageChange(next)
    setJumpValue('')
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-caption text-fg-muted tabular-nums">{summary}</span>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Select
          aria-label={t('common.pagination.pageSizeLabel')}
          value={String(pageSize)}
          onValueChange={(value) => onPageSizeChange(Number(value))}
          options={pageSizeOptions}
          className="h-9 w-28 text-xs"
        />
        <nav
          className="flex flex-wrap items-center justify-end gap-1"
          aria-label={t('common.pagination.label')}
        >
          <IconButton
            size="icon-sm"
            aria-label={t('common.pagination.prev')}
            disabled={current <= 1}
            onClick={() => onPageChange(current - 1)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </IconButton>
          {items.map((item, index) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${index}`}
                className="flex size-8 items-center justify-center text-xs text-fg-subtle"
                aria-hidden="true"
              >
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === current ? 'page' : undefined}
                aria-label={t('common.pagination.page', { page: item })}
                className={cn(
                  'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-caption tabular-nums transition-colors',
                  item === current
                    ? 'primary-action border border-transparent font-semibold'
                    : 'border border-border bg-surface text-fg-muted hover:bg-surface-muted hover:text-fg',
                )}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            ),
          )}
          <IconButton
            size="icon-sm"
            aria-label={t('common.pagination.next')}
            disabled={current >= totalPages}
            onClick={() => onPageChange(current + 1)}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </IconButton>
        </nav>
        <div className="hidden items-center gap-1.5 text-xs text-fg-muted sm:flex">
          <span>{t('common.pagination.jumpTo')}</span>
          <input
            aria-label={t('common.pagination.jumpToLabel')}
            inputMode="numeric"
            value={jumpValue}
            onChange={(event) => setJumpValue(event.target.value.replace(/\D/g, ''))}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleJump()
            }}
            onBlur={() => {
              if (jumpValue) handleJump()
            }}
            className="h-8 w-12 rounded-control border border-input-border bg-input text-center text-xs text-fg tabular-nums transition-colors outline-none"
          />
          <span>{t('common.pagination.jumpSuffix')}</span>
        </div>
      </div>
    </div>
  )
}
