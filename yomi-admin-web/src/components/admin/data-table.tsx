import { useState, type ReactNode } from 'react'

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type RowData,
} from '@tanstack/react-table'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { useSmoothLoading } from '@/hooks/useSmoothLoading'
import { cn } from '@/lib/utils'

/* eslint-disable @typescript-eslint/no-unused-vars */
declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    width?: number
    minWidth?: number
    align?: 'left' | 'center' | 'right'
    headerClassName?: string
    cellClassName?: string
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

export interface DataTablePagination {
  total: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

export interface DataTableProps<TData> {
  columns: ColumnDef<TData>[]
  data: TData[]
  loading?: boolean
  toolbar?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  pagination?: DataTablePagination
  getRowId?: (row: TData) => string
  className?: string
}

function alignClass(align?: 'left' | 'center' | 'right') {
  if (align === 'center') return 'text-center'
  if (align === 'right') return 'text-right'
  return undefined
}

export function DataTable<TData>({
  columns,
  data,
  loading = false,
  toolbar,
  emptyTitle,
  emptyDescription,
  emptyAction,
  pagination,
  getRowId,
  className,
}: DataTableProps<TData>) {
  const { t } = useTranslation()
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId,
  })

  const loadingVisible = useSmoothLoading(loading)
  const [prevLoading, setPrevLoading] = useState(loading)
  const [skeletonMode, setSkeletonMode] = useState(loading && data.length === 0)

  if (loading !== prevLoading) {
    setPrevLoading(loading)
    if (loading) setSkeletonMode(data.length === 0)
  }

  const headerGroups = table.getHeaderGroups()
  const rows = table.getRowModel().rows
  const showEmpty = !loadingVisible && rows.length === 0
  const showSkeleton = loadingVisible && skeletonMode
  const showOverlay = loadingVisible

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-panel border border-border bg-surface shadow-card',
        className,
      )}
    >
      {toolbar && (
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">{toolbar}</div>
      )}

      {showEmpty ? (
        <EmptyState
          title={emptyTitle ?? t('common.empty')}
          description={emptyDescription}
          action={emptyAction}
        />
      ) : (
        <div className="relative">
          <div
            className="overflow-x-auto rounded-t-panel"
            role="region"
            aria-label={t('common.tableRegion')}
            aria-busy={loading || undefined}
            tabIndex={0}
          >
            <table className="w-full border-separate border-spacing-0 text-left text-sm">
              <thead>
                {headerGroups.map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      const meta = header.column.columnDef.meta
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          style={{ width: meta?.width, minWidth: meta?.minWidth }}
                          className={cn(
                            'h-12 border-b border-border bg-surface-muted px-4 text-caption font-medium tracking-wide whitespace-nowrap text-fg-muted first:pl-5.75 last:pr-5.5',
                            alignClass(meta?.align),
                            meta?.headerClassName,
                          )}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      )
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {showSkeleton
                  ? Array.from({ length: 6 }, (_, rowIndex) => (
                      <tr key={rowIndex}>
                        {columns.map((_, cellIndex) => (
                          <td
                            key={cellIndex}
                            className={cn('px-4 py-4', rowIndex < 5 && 'border-b border-border')}
                          >
                            <Skeleton className="h-4 w-full max-w-40" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : rows.map((row) => {
                      const isLast = row.index === rows.length - 1
                      return (
                        <tr
                          key={row.id}
                          className="group animate-row-enter motion-reduce:animate-none"
                        >
                          {row.getVisibleCells().map((cell) => {
                            const meta = cell.column.columnDef.meta
                            return (
                              <td
                                key={cell.id}
                                style={{ width: meta?.width, minWidth: meta?.minWidth }}
                                className={cn(
                                  'h-16 px-4 py-2.25 align-middle text-table-fg tabular-nums transition-colors group-hover:bg-primary-soft/35 first:pl-5.75 last:pr-5.5',
                                  !isLast && 'border-b border-divider',
                                  alignClass(meta?.align),
                                  meta?.cellClassName,
                                )}
                              >
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
              </tbody>
            </table>
          </div>
          <div
            role="status"
            aria-hidden={!showOverlay}
            className={cn(
              'pointer-events-none absolute inset-0 z-10 flex items-center justify-center',
              loading && 'pointer-events-auto',
            )}
          >
            <div
              aria-hidden="true"
              className={cn(
                'absolute inset-0 rounded-t-panel bg-surface/70 transition-opacity duration-200 ease-out motion-reduce:transition-none',
                showOverlay ? 'opacity-100' : 'opacity-0',
              )}
            />
            {showOverlay && (
              <div className="relative flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-caption font-medium text-fg-muted shadow-popover">
                <Spinner className="size-4 text-primary-text" />
                <span>{t('common.loading')}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {pagination && (
        <div className="border-t border-border p-4 sm:px-5.5 sm:py-4.25">
          <Pagination {...pagination} />
        </div>
      )}
    </div>
  )
}
