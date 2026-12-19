import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { DataTable } from '@/components/admin/data-table'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { Badge, type Tone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DateTimeRangePicker } from '@/components/ui/date-range-picker'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { getAuditLogPage } from '@/features/system-audit-log/api'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime, todayRange } from '@/lib/datetime'
import type { AuditLogItem, AuditLogPhase, AuditLogResult } from '@/api/types'

type AuditListParams = {
  page: number
  pageSize: number
  keyword: string
  eventCode: string
  phase: AuditLogPhase | ''
  result: AuditLogResult | ''
  auditId: string
  startTime: number
  endTime: number
}

interface AuditFilters {
  keyword: string
  auditId: string
  eventCode: string
  phase: AuditLogPhase | ''
  result: AuditLogResult | ''
  timeRange: [Date, Date]
}

const EVENT_CODES = ['auth.login', 'auth.change_password', 'auth.reset_password'] as const

const EVENT_LABEL_KEYS: Record<string, string> = {
  'auth.login': 'system.auditLog.events.login',
  'auth.change_password': 'system.auditLog.events.changePassword',
  'auth.reset_password': 'system.auditLog.events.resetPassword',
}

const RESULT_TONES: Record<AuditLogResult, Tone> = {
  PENDING: 'info',
  SUCCESS: 'success',
  FAILURE: 'danger',
}

export function SystemAuditLogPage() {
  const { t, i18n } = useTranslation()
  const initialRange = useMemo(() => todayRange(), [])
  const defaults = useMemo<AuditListParams>(
    () => ({
      page: 1,
      pageSize: 10,
      keyword: '',
      eventCode: '',
      phase: '',
      result: '',
      auditId: '',
      startTime: initialRange[0].getTime(),
      endTime: initialRange[1].getTime(),
    }),
    [initialRange],
  )
  const [params, updateParams] = useListParams<AuditListParams>(defaults)
  const [filters, setFilters] = useState<AuditFilters>(() => ({
    keyword: params.keyword,
    auditId: params.auditId,
    eventCode: params.eventCode,
    phase: params.phase,
    result: params.result,
    timeRange: [new Date(params.startTime), new Date(params.endTime)],
  }))

  useEffect(() => {
    setFilters({
      keyword: params.keyword,
      auditId: params.auditId,
      eventCode: params.eventCode,
      phase: params.phase,
      result: params.result,
      timeRange: [new Date(params.startTime), new Date(params.endTime)],
    })
  }, [
    params.keyword,
    params.auditId,
    params.eventCode,
    params.phase,
    params.result,
    params.startTime,
    params.endTime,
  ])

  const auditIdSearching = params.auditId.trim() !== ''
  useEffect(() => {
    const keyword = filters.keyword.trim()
    const auditId = filters.auditId.trim()
    if (keyword === params.keyword && auditId === params.auditId) return
    const timer = window.setTimeout(() => {
      updateParams({ keyword, auditId }, { resetPage: true })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [filters.keyword, filters.auditId, params.keyword, params.auditId, updateParams])

  const query = useQuery({
    queryKey: ['audit-logs', params],
    queryFn: () =>
      getAuditLogPage({
        page: params.page,
        pageSize: params.pageSize,
        keyword: params.keyword || undefined,
        eventCode: params.eventCode || undefined,
        phase: params.phase || undefined,
        result: params.result || undefined,
        auditId: params.auditId.trim() || undefined,
        startTime: auditIdSearching ? undefined : params.startTime,
        endTime: auditIdSearching ? undefined : params.endTime,
      }),
    placeholderData: keepPreviousData,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  function applyFilters(next: AuditFilters) {
    const nextValues = {
      keyword: next.keyword.trim(),
      auditId: next.auditId.trim(),
      eventCode: next.eventCode,
      phase: next.phase,
      result: next.result,
      startTime: next.timeRange[0].getTime(),
      endTime: next.timeRange[1].getTime(),
    }
    const unchanged =
      nextValues.keyword === params.keyword &&
      nextValues.auditId === params.auditId &&
      nextValues.eventCode === params.eventCode &&
      nextValues.phase === params.phase &&
      nextValues.result === params.result &&
      nextValues.startTime === params.startTime &&
      nextValues.endTime === params.endTime
    if (unchanged && params.page === 1) {
      void query.refetch()
      return
    }
    updateParams(nextValues, { resetPage: true })
  }

  function applyFilterPatch(patch: Partial<AuditFilters>) {
    const next = {
      ...filters,
      keyword: filters.keyword.trim(),
      auditId: filters.auditId.trim(),
      ...patch,
    }
    setFilters(next)
    applyFilters(next)
  }

  function handleSearch() {
    applyFilters({ ...filters, keyword: filters.keyword.trim(), auditId: filters.auditId.trim() })
  }

  function handleReset() {
    const empty: AuditFilters = {
      keyword: '',
      auditId: '',
      eventCode: '',
      phase: '',
      result: '',
      timeRange: todayRange(),
    }
    setFilters(empty)
    applyFilters(empty)
  }

  function eventLabel(code: string) {
    const key = EVENT_LABEL_KEYS[code]
    return key ? t(key) : code
  }

  function bizCodeText(code: string) {
    if (!code || code === 'OK') return ''
    const key = `errors.codes.${code}`
    return i18n.exists(key) ? t(key) : code
  }

  function operatorText(row: AuditLogItem) {
    if (row.operatorName) return row.operatorName
    return row.operatorId !== '0' ? `#${row.operatorId}` : t('system.auditLog.unknownOperator')
  }

  function targetText(row: AuditLogItem) {
    if (!row.targetType) return t('system.auditLog.noTarget')
    return (
      row.targetName || (row.targetId !== '0' ? `#${row.targetId}` : t('system.auditLog.noTarget'))
    )
  }

  const eventOptions: SelectOption[] = [
    { value: '', label: t('system.auditLog.allEvents') },
    ...EVENT_CODES.map((code) => ({ value: code, label: eventLabel(code) })),
  ]
  const phaseOptions: SelectOption[] = [
    { value: '', label: t('system.auditLog.allPhases') },
    { value: 'STARTED', label: t('system.auditLog.phases.started') },
    { value: 'FINISHED', label: t('system.auditLog.phases.finished') },
  ]
  const resultOptions: SelectOption[] = [
    { value: '', label: t('system.auditLog.allResults') },
    { value: 'PENDING', label: t('system.auditLog.results.pending') },
    { value: 'SUCCESS', label: t('system.auditLog.results.success') },
    { value: 'FAILURE', label: t('system.auditLog.results.failure') },
  ]

  const columns: ColumnDef<AuditLogItem>[] = [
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
      cell: ({ row }) => <Badge tone="neutral">{eventLabel(row.original.eventCode)}</Badge>,
    },
    {
      id: 'operator',
      header: t('system.auditLog.columns.operator'),
      meta: { minWidth: 160 },
      cell: ({ row }) => {
        const operator = row.original
        return (
          <div>
            <div className="text-fg">{operatorText(operator)}</div>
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
      cell: ({ row }) => <span className="text-fg">{targetText(row.original)}</span>,
    },
    {
      id: 'result',
      header: t('system.auditLog.columns.result'),
      meta: { minWidth: 180 },
      cell: ({ row }) => {
        const result = row.original
        const reason = bizCodeText(result.bizCode)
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

  return (
    <div>
      <ListToolbar
        actions={
          <Button variant="secondary" onClick={handleReset}>
            {t('common.action.reset')}
          </Button>
        }
      >
        <Input
          className="w-60"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.auditLog.searchPlaceholder')}
          value={filters.keyword}
          onChange={(event) =>
            setFilters((current) => ({ ...current, keyword: event.target.value }))
          }
          onKeyDown={(event) => {
            if (event.key === 'Enter') handleSearch()
          }}
          onClear={() => {
            const next = { ...filters, keyword: '' }
            setFilters(next)
            applyFilters(next)
          }}
        />
        <Input
          className="w-44"
          clearable
          placeholder={t('system.auditLog.auditIdPlaceholder')}
          value={filters.auditId}
          onChange={(event) =>
            setFilters((current) => ({ ...current, auditId: event.target.value }))
          }
          onKeyDown={(event) => {
            if (event.key === 'Enter') handleSearch()
          }}
          onClear={() => {
            const next = { ...filters, auditId: '' }
            setFilters(next)
            applyFilters(next)
          }}
        />
        <Select
          aria-label={t('system.auditLog.columns.event')}
          className="w-36"
          value={filters.eventCode}
          onValueChange={(value) => applyFilterPatch({ eventCode: value })}
          options={eventOptions}
        />
        <Select
          aria-label={t('system.auditLog.columns.phase')}
          className="w-32"
          value={filters.phase}
          onValueChange={(value) => applyFilterPatch({ phase: value as AuditLogPhase | '' })}
          options={phaseOptions}
        />
        <Select
          aria-label={t('system.auditLog.columns.result')}
          className="w-36"
          value={filters.result}
          onValueChange={(value) => applyFilterPatch({ result: value as AuditLogResult | '' })}
          options={resultOptions}
        />
        <DateTimeRangePicker
          value={filters.timeRange}
          disabled={filters.auditId.trim() !== ''}
          onChange={(range) => applyFilterPatch({ timeRange: range })}
        />
      </ListToolbar>

      <DataTable
        columns={columns}
        data={items}
        loading={query.isFetching}
        getRowId={(row) => row.id}
        pagination={{
          total,
          page: params.page,
          pageSize: params.pageSize,
          onPageChange: (page) => updateParams({ page }),
          onPageSizeChange: (pageSize) => updateParams({ pageSize, page: 1 }),
        }}
      />
    </div>
  )
}
