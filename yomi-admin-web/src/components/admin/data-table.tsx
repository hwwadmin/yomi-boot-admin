import type { ReactNode } from 'react'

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

  const headerGroups = table.getHeaderGroups()
  const rows = table.getRowModel().rows
  const showEmpty = !loading && rows.length === 0
  const showSkeleton = loading && data.length === 0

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
        <div
          className="overflow-x-auto rounded-t-panel focus-visible:-outline-offset-2"
          role="region"
          aria-label={t('common.tableRegion')}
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
            <tbody className={cn('transition-opacity', loading && data.length > 0 && 'opacity-60')}>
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
                      <tr key={row.id} className="group">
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
      )}

      {pagination && (
        <div className="border-t border-border p-4 sm:px-5.5 sm:py-4.25">
          <Pagination {...pagination} />
        </div>
      )}
    </div>
  )
}
