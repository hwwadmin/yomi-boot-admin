import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'
import { Eye } from 'lucide-react'

import { RowActions } from '@/components/admin/row-actions'
import { Badge } from '@/components/ui/badge'
import { formatDateTime } from '@/lib/datetime'
import { methodTone, recordResultTone } from '@/features/system-http-record/httpRecordMeta'
import type { HttpRecordItem } from '@/api/types'

export interface HttpRecordColumnsOptions {
  t: TFunction
  onOpenDetail: (row: HttpRecordItem) => void
}

export function createHttpRecordColumns({
  t,
  onOpenDetail,
}: HttpRecordColumnsOptions): ColumnDef<HttpRecordItem>[] {
  return [
    {
      id: 'requestAt',
      header: t('system.httpRecord.columns.requestAt'),
      meta: { width: 180, cellClassName: 'text-xs whitespace-nowrap text-fg-muted tabular-nums' },
      cell: ({ row }) => formatDateTime(row.original.requestAt),
    },
    {
      id: 'method',
      header: t('system.httpRecord.columns.method'),
      meta: { width: 84, align: 'center' },
      cell: ({ row }) => (
        <Badge tone={methodTone(row.original.method)} className="font-mono">
          {row.original.method}
        </Badge>
      ),
    },
    {
      id: 'path',
      header: t('system.httpRecord.columns.path'),
      meta: { minWidth: 200 },
      cell: ({ row }) => (
        <span
          className="block max-w-72 truncate font-mono text-xs text-fg-muted"
          title={row.original.path}
        >
          {row.original.path}
        </span>
      ),
    },
    {
      id: 'result',
      header: t('system.httpRecord.columns.result'),
      meta: { width: 170, align: 'center' },
      cell: ({ row }) => (
        <Badge
          tone={recordResultTone(row.original)}
          className="max-w-full text-left break-all whitespace-normal"
        >
          {row.original.bizCode || row.original.statusCode}
        </Badge>
      ),
    },
    {
      id: 'duration',
      header: t('system.httpRecord.columns.duration'),
      meta: {
        width: 90,
        align: 'right',
        cellClassName: 'whitespace-nowrap text-xs text-fg-muted tabular-nums',
      },
      cell: ({ row }) => `${row.original.durationMs} ${t('common.unit.ms')}`,
    },
    {
      id: 'userId',
      header: t('system.httpRecord.columns.userId'),
      meta: { width: 160, cellClassName: 'whitespace-nowrap font-mono text-xs text-fg-muted' },
      cell: ({ row }) => (row.original.userId === '0' ? t('common.none') : row.original.userId),
    },
    {
      id: 'actions',
      header: t('system.httpRecord.columns.actions'),
      meta: { width: 80, cellClassName: 'whitespace-nowrap' },
      cell: ({ row }) => (
        <RowActions
          actions={[
            {
              key: 'detail',
              label: t('system.httpRecord.detail'),
              icon: <Eye className="size-4" aria-hidden="true" />,
              onClick: () => onOpenDetail(row.original),
            },
          ]}
        />
      ),
    },
  ]
}
