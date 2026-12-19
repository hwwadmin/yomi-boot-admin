import type { ColumnDef } from '@tanstack/react-table'
import type { TFunction } from 'i18next'

import { Badge } from '@/components/ui/badge'
import { formatDateTime } from '@/lib/datetime'
import { RESULT_TONES, bizCodeText, eventLabel } from '@/features/system-audit-log/auditLogMeta'
import type { AuditLogItem } from '@/api/types'

export interface AuditLogColumnsOptions {
  t: TFunction
}

function operatorText(t: TFunction, row: AuditLogItem): string {
  if (row.operatorName) return row.operatorName
  return row.operatorId !== '0' ? `#${row.operatorId}` : t('system.auditLog.unknownOperator')
}

function targetText(t: TFunction, row: AuditLogItem): string {
  if (!row.targetType) return t('system.auditLog.noTarget')
  return (
    row.targetName || (row.targetId !== '0' ? `#${row.targetId}` : t('system.auditLog.noTarget'))
  )
}

export function createAuditLogColumns({ t }: AuditLogColumnsOptions): ColumnDef<AuditLogItem>[] {
  return [
    {
      id: 'createTime',
      header: t('system.auditLog.columns.createTime'),
      meta: { width: 180, cellClassName: 'text-xs whitespace-nowrap text-fg-muted tabular-nums' },
      cell: ({ row }) => formatDateTime(row.original.createTime),
    },
    {
      id: 'auditId',
      header: t('system.auditLog.columns.auditId'),
      meta: { minWidth: 120, cellClassName: 'font-mono text-xs text-fg-muted' },
      cell: ({ row }) => <span title={row.original.auditId}>{row.original.auditId}</span>,
    },
    {
      id: 'phase',
      header: t('system.auditLog.columns.phase'),
      meta: { width: 86, align: 'center' },
      cell: ({ row }) => (
        <Badge tone={row.original.phase === 'STARTED' ? 'info' : 'success'}>
          {t(
            row.original.phase === 'STARTED'
              ? 'system.auditLog.phases.started'
              : 'system.auditLog.phases.finished',
          )}
        </Badge>
      ),
    },
    {
      id: 'event',
      header: t('system.auditLog.columns.event'),
      meta: { minWidth: 130 },
      cell: ({ row }) => <Badge tone="neutral">{eventLabel(t, row.original.eventCode)}</Badge>,
    },
    {
      id: 'operator',
      header: t('system.auditLog.columns.operator'),
      meta: { minWidth: 160 },
      cell: ({ row }) => {
        const operator = row.original
        return (
          <div>
            <div className="text-fg">{operatorText(t, operator)}</div>
            {operator.operatorId !== '0' && (
              <div className="text-xs text-fg-subtle">#{operator.operatorId}</div>
            )}
          </div>
        )
      },
    },
    {
      id: 'target',
      header: t('system.auditLog.columns.target'),
      meta: { minWidth: 140 },
      cell: ({ row }) => <span className="text-fg">{targetText(t, row.original)}</span>,
    },
    {
      id: 'result',
      header: t('system.auditLog.columns.result'),
      meta: { minWidth: 180 },
      cell: ({ row }) => {
        const result = row.original
        const reason = bizCodeText(t, result.bizCode)
        return (
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={RESULT_TONES[result.result]}>
              {t(
                result.result === 'PENDING'
                  ? 'system.auditLog.results.pending'
                  : result.result === 'SUCCESS'
                    ? 'system.auditLog.results.success'
                    : 'system.auditLog.results.failure',
              )}
            </Badge>
            {reason && <span className="text-xs text-fg-muted">{reason}</span>}
          </div>
        )
      },
    },
    {
      id: 'clientIp',
      header: t('system.auditLog.columns.clientIp'),
      meta: { width: 140, cellClassName: 'whitespace-nowrap font-mono text-xs text-fg-muted' },
      cell: ({ row }) => row.original.clientIp || t('common.none'),
    },
  ]
}
