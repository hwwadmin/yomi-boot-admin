import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { DataTable } from '@/components/admin/data-table'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { DateTimeRangePicker } from '@/components/ui/date-range-picker'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getHttpRecordDetail, getHttpRecordPage } from '@/features/system-http-record/api'
import { HttpRecordDetailContent } from '@/features/system-http-record/HttpRecordDetailContent'
import { createHttpRecordColumns } from '@/features/system-http-record/httpRecordColumns'
import {
  METHODS,
  STATUS_CLASSES,
  STATUS_CLASS_LABEL_KEYS,
} from '@/features/system-http-record/httpRecordMeta'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { usePageBounds } from '@/hooks/usePageBounds'
import { todayRange } from '@/lib/datetime'
import { queryKeys } from '@/lib/queryKeys'
import { createEnumParamParser, parsePageSizeParam } from '@/lib/listParsers'
import type { HttpRecordItem } from '@/api/types'

type HttpRecordListParams = {
  page: number
  pageSize: number
  keyword: string
  method: string
  statusClass: string
  startTime: number
  endTime: number
}

const parseHttpMethod = createEnumParamParser(METHODS)
const parseStatusClass = createEnumParamParser(STATUS_CLASSES)

const HTTP_RECORD_PARSERS: ListParamParsers<HttpRecordListParams> = {
  pageSize: parsePageSizeParam,
  method: parseHttpMethod,
  statusClass: parseStatusClass,
}

export function SystemHttpRecordPage() {
  const { t } = useTranslation()
  const initialRange = useMemo(() => todayRange(), [])
  const defaults = useMemo<HttpRecordListParams>(
    () => ({
      page: 1,
      pageSize: 10,
      keyword: '',
      method: '',
      statusClass: '',
      startTime: initialRange[0].getTime(),
      endTime: initialRange[1].getTime(),
    }),
    [initialRange],
  )
  const [params, updateParams] = useListParams<HttpRecordListParams>(defaults, HTTP_RECORD_PARSERS)
  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )
  const timeRange = useMemo<[Date, Date]>(
    () => [new Date(params.startTime), new Date(params.endTime)],
    [params.startTime, params.endTime],
  )
  const [detailId, setDetailId] = useState<string | null>(null)

  const query = useQuery({
    queryKey: queryKeys.httpRecords.list(params),
    queryFn: ({ signal }) =>
      getHttpRecordPage(
        {
          page: params.page,
          pageSize: params.pageSize,
          keyword: params.keyword || undefined,
          method: params.method || undefined,
          statusClass: params.statusClass || undefined,
          startTime: params.startTime,
          endTime: params.endTime,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
  })
  const detailQuery = useQuery({
    queryKey: queryKeys.httpRecords.detail(detailId),
    queryFn: ({ signal }) => getHttpRecordDetail(detailId ?? '', signal),
    enabled: detailId !== null,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0
  usePageBounds(params.page, query.isSuccess ? total : undefined, params.pageSize, (page) =>
    updateParams({ page }),
  )

  function handleReset() {
    keywordFilter.setValue('')
    updateParams(
      {
        keyword: '',
        method: '',
        statusClass: '',
        startTime: defaults.startTime,
        endTime: defaults.endTime,
      },
      { resetPage: true },
    )
  }

  const handleOpenDetail = useCallback((row: HttpRecordItem) => setDetailId(row.id), [])

  const methodOptions: SelectOption[] = [
    { value: '', label: t('system.httpRecord.allMethods') },
    ...METHODS.map((method) => ({ value: method, label: method })),
  ]
  const statusClassOptions: SelectOption[] = [
    { value: '', label: t('system.httpRecord.allStatus') },
    ...STATUS_CLASSES.map((statusClass) => ({
      value: statusClass,
      label: t(STATUS_CLASS_LABEL_KEYS[statusClass] ?? statusClass),
    })),
  ]

  const columns = useMemo(
    () => createHttpRecordColumns({ t, onOpenDetail: handleOpenDetail }),
    [t, handleOpenDetail],
  )

  const detail = detailQuery.data

  return (
    <div>
      <ListToolbar onReset={handleReset}>
        <Input
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.httpRecord.searchPlaceholder')}
          value={keywordFilter.value}
          onChange={(event) => keywordFilter.setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') keywordFilter.submit()
          }}
          onClear={keywordFilter.clear}
        />
        <Select
          aria-label={t('system.httpRecord.columns.method')}
          className="w-36"
          value={params.method}
          onValueChange={(value) =>
            updateParams({ method: parseHttpMethod(value) ?? '' }, { resetPage: true })
          }
          options={methodOptions}
        />
        <Select
          aria-label={t('common.field.status')}
          className="w-36"
          value={params.statusClass}
          onValueChange={(value) =>
            updateParams({ statusClass: parseStatusClass(value) ?? '' }, { resetPage: true })
          }
          options={statusClassOptions}
        />
        <DateTimeRangePicker
          value={timeRange}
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

      <Dialog
        open={detailId !== null}
        onOpenChange={(open) => {
          if (!open) setDetailId(null)
        }}
        title={t('system.httpRecord.dialog.title')}
        size="3xl"
      >
        {detailQuery.isError ? (
          <QueryErrorState
            className="border-0 bg-transparent px-0 py-8 shadow-none"
            onRetry={() => void detailQuery.refetch()}
            retrying={detailQuery.isFetching}
          />
        ) : detailQuery.isPending ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="flex flex-col gap-1.5">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-32" />
                </div>
              ))}
            </div>
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : detail ? (
          <HttpRecordDetailContent detail={detail} />
        ) : null}
      </Dialog>
    </div>
  )
}
