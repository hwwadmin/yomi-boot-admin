import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { FilterSearchInput } from '@/components/admin/filter-search-input'
import { ListPage } from '@/components/admin/list-page'
import { DateTimeRangePicker } from '@/components/ui/date-range-picker'
import { Select, type SelectOption } from '@/components/ui/select'
import { getAuditLogPage } from '@/features/system-audit-log/api'
import { createAuditLogColumns } from '@/features/system-audit-log/auditLogColumns'
import { EVENT_CODES, eventLabel } from '@/features/system-audit-log/auditLogMeta'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { useListPagination } from '@/hooks/useListPagination'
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
    staleTime: 0,
    refetchOnMount: 'always',
    placeholderData: keepPreviousData,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const pagination = useListPagination({
    params,
    updateParams,
    total,
    ready: query.isSuccess,
  })

  function handleSearch() {
    const keywordSubmitted = keywordFilter.submit()
    const auditIdSubmitted = auditIdFilter.submit()
    if (!keywordSubmitted && !auditIdSubmitted) void query.refetch()
  }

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
    <ListPage
      query={query}
      filters={
        <>
          <FilterSearchInput
            className="w-60"
            filter={keywordFilter}
            placeholder={t('system.auditLog.searchPlaceholder')}
          />
          <FilterSearchInput
            className="w-44"
            filter={auditIdFilter}
            placeholder={t('system.auditLog.auditIdPlaceholder')}
            showIcon={false}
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
        </>
      }
      onSearch={handleSearch}
      onReset={handleReset}
      columns={columns}
      data={items}
      getRowId={(row) => row.id}
      pagination={pagination}
    />
  )
}
