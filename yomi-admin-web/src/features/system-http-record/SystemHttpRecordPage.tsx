import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { FilterSearchInput } from '@/components/admin/filter-search-input'
import { ListPage } from '@/components/admin/list-page'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Checkbox } from '@/components/ui/checkbox'
import { DateTimeRangePicker } from '@/components/ui/date-range-picker'
import { Dialog } from '@/components/ui/dialog'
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
import type { ListParamParsers } from '@/hooks/useListParams'
import { useListQuery } from '@/hooks/useListQuery'
import { todayRange } from '@/lib/datetime'
import { queryKeys } from '@/lib/queryKeys'
import { createEnumParamParser, parsePageSizeParam } from '@/lib/listParsers'
import type { HttpRecordItem } from '@/api/types'

type HttpRecordListParams = {
  page: number
  pageSize: number
  keyword: string
  exact: string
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
      exact: '',
      method: '',
      statusClass: '',
      startTime: initialRange[0].getTime(),
      endTime: initialRange[1].getTime(),
    }),
    [initialRange],
  )
  const { params, updateParams, query, items, pagination } = useListQuery({
    defaults,
    parsers: HTTP_RECORD_PARSERS,
    queryKey: queryKeys.httpRecords.list,
    queryFn: (listParams, signal) =>
      getHttpRecordPage(
        {
          page: listParams.page,
          pageSize: listParams.pageSize,
          ...(listParams.exact === '1'
            ? { traceParent: listParams.keyword || undefined }
            : { keyword: listParams.keyword || undefined }),
          method: listParams.method || undefined,
          statusClass: listParams.statusClass || undefined,
          startTime: listParams.startTime,
          endTime: listParams.endTime,
        },
        signal,
      ),
  })
  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )
  const timeRange = useMemo<[Date, Date]>(
    () => [new Date(params.startTime), new Date(params.endTime)],
    [params.startTime, params.endTime],
  )
  const [detailId, setDetailId] = useState<string | null>(null)

  const detailQuery = useQuery({
    queryKey: queryKeys.httpRecords.detail(detailId),
    queryFn: ({ signal }) => getHttpRecordDetail(detailId ?? '', signal),
    enabled: detailId !== null,
  })

  function handleSearch() {
    if (keywordFilter.submit()) return
    void query.refetch()
  }

  function handleReset() {
    keywordFilter.setValue('')
    updateParams(
      {
        keyword: '',
        exact: '',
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
    <ListPage
      query={query}
      filters={
        <>
          <FilterSearchInput
            className="w-72"
            filter={keywordFilter}
            placeholder={
              params.exact === '1'
                ? t('system.httpRecord.exactPlaceholder')
                : t('system.httpRecord.searchPlaceholder')
            }
          />
          <Checkbox
            checked={params.exact === '1'}
            onCheckedChange={(checked) =>
              updateParams(
                { exact: checked ? '1' : '', keyword: keywordFilter.value.trim() },
                { resetPage: true },
              )
            }
          >
            {t('system.httpRecord.exactMatch')}
          </Checkbox>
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
            onClear={() =>
              updateParams(
                { startTime: defaults.startTime, endTime: defaults.endTime },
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
    >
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
            embedded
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
    </ListPage>
  )
}
