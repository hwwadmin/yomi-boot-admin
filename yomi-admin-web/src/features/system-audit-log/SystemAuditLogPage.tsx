import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { DataTable } from '@/components/admin/data-table'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { DateTimeRangePicker } from '@/components/ui/date-range-picker'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { getAuditLogPage } from '@/features/system-audit-log/api'
import { createAuditLogColumns } from '@/features/system-audit-log/auditLogColumns'
import { EVENT_CODES, eventLabel } from '@/features/system-audit-log/auditLogMeta'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { usePageBounds } from '@/hooks/usePageBounds'
import { todayRange } from '@/lib/datetime'
import { queryKeys } from '@/lib/queryKeys'
import { createEnumParamParser, parsePageSizeParam } from '@/lib/listParsers'
import type { AuditLogPhase, AuditLogResult } from '@/api/types'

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

const parseAuditPhase = createEnumParamParser<AuditLogPhase>(['STARTED', 'FINISHED'])
const parseAuditResult = createEnumParamParser<AuditLogResult>(['PENDING', 'SUCCESS', 'FAILURE'])

const AUDIT_PARSERS: ListParamParsers<AuditListParams> = {
  pageSize: parsePageSizeParam,
  phase: parseAuditPhase,
  result: parseAuditResult,
}

export function SystemAuditLogPage() {
  const { t } = useTranslation()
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
  const [params, updateParams] = useListParams<AuditListParams>(defaults, AUDIT_PARSERS)
  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )
  const auditIdFilter = useDebouncedFilterInput(params.auditId, (value) =>
    updateParams({ auditId: value }, { resetPage: true }),
  )
  const auditIdSearching = params.auditId.trim() !== ''
  const timeRange = useMemo<[Date, Date]>(
    () => [new Date(params.startTime), new Date(params.endTime)],
    [params.startTime, params.endTime],
  )

  const query = useQuery({
    queryKey: queryKeys.auditLogs.list(params),
    queryFn: ({ signal }) =>
      getAuditLogPage(
        {
          page: params.page,
          pageSize: params.pageSize,
          keyword: params.keyword || undefined,
          eventCode: params.eventCode || undefined,
          phase: params.phase || undefined,
          result: params.result || undefined,
          auditId: params.auditId.trim() || undefined,
          startTime: auditIdSearching ? undefined : params.startTime,
          endTime: auditIdSearching ? undefined : params.endTime,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0
  usePageBounds(params.page, query.isSuccess ? total : undefined, params.pageSize, (page) =>
    updateParams({ page }),
  )

  function handleReset() {
    keywordFilter.setValue('')
    auditIdFilter.setValue('')
    updateParams(
      {
        keyword: '',
        auditId: '',
        eventCode: '',
        phase: '',
        result: '',
        startTime: defaults.startTime,
        endTime: defaults.endTime,
      },
      { resetPage: true },
    )
  }

  const eventOptions: SelectOption[] = [
    { value: '', label: t('system.auditLog.allEvents') },
    ...EVENT_CODES.map((code) => ({ value: code, label: eventLabel(t, code) })),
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

  const columns = useMemo(() => createAuditLogColumns({ t }), [t])

  return (
    <div>
      <ListToolbar onReset={handleReset}>
        <Input
          className="w-60"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.auditLog.searchPlaceholder')}
          value={keywordFilter.value}
          onChange={(event) => keywordFilter.setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') keywordFilter.submit()
          }}
          onClear={keywordFilter.clear}
        />
        <Input
          className="w-44"
          clearable
          placeholder={t('system.auditLog.auditIdPlaceholder')}
          value={auditIdFilter.value}
          onChange={(event) => auditIdFilter.setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') auditIdFilter.submit()
          }}
          onClear={auditIdFilter.clear}
        />
        <Select
          aria-label={t('system.auditLog.columns.event')}
          className="w-36"
          value={params.eventCode}
          onValueChange={(value) => updateParams({ eventCode: value }, { resetPage: true })}
          options={eventOptions}
        />
        <Select
          aria-label={t('system.auditLog.columns.phase')}
          className="w-32"
          value={params.phase}
          onValueChange={(value) =>
            updateParams({ phase: parseAuditPhase(value) ?? '' }, { resetPage: true })
          }
          options={phaseOptions}
        />
        <Select
          aria-label={t('system.auditLog.columns.result')}
          className="w-36"
          value={params.result}
          onValueChange={(value) =>
            updateParams({ result: parseAuditResult(value) ?? '' }, { resetPage: true })
          }
          options={resultOptions}
        />
        <DateTimeRangePicker
          value={timeRange}
          disabled={auditIdSearching}
          onChange={(range) =>
            updateParams(
              { startTime: range[0].getTime(), endTime: range[1].getTime() },
              { resetPage: true },
            )
          }
        />
      </ListToolbar>

      {query.isError ? (
        <QueryErrorState onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : (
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
      )}
    </div>
  )
}
