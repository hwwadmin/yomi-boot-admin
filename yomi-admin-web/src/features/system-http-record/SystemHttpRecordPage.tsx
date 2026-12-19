import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { DescriptionItem, DescriptionList } from '@/components/admin/description-list'
import { DataTable } from '@/components/admin/data-table'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { RowActions } from '@/components/admin/row-actions'
import { Badge, type Tone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DateTimeRangePicker } from '@/components/ui/date-range-picker'
import { Drawer } from '@/components/ui/drawer'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { getHttpRecordDetail, getHttpRecordPage } from '@/features/system-http-record/api'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime, todayRange } from '@/lib/datetime'
import type { HttpRecordDetail, HttpRecordItem } from '@/api/types'

type HttpRecordListParams = {
  page: number
  pageSize: number
  keyword: string
  method: string
  statusClass: string
  startTime: number
  endTime: number
}

interface HttpRecordFilters {
  keyword: string
  method: string
  statusClass: string
  timeRange: [Date, Date]
}

const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const
const STATUS_CLASSES = ['2xx', '3xx', '4xx', '5xx'] as const

const STATUS_CLASS_LABEL_KEYS: Record<string, string> = {
  '2xx': 'system.httpRecord.statusClass.success',
  '3xx': 'system.httpRecord.statusClass.redirect',
  '4xx': 'system.httpRecord.statusClass.clientError',
  '5xx': 'system.httpRecord.statusClass.serverError',
}

const METHOD_TONES: Record<string, Tone> = {
  GET: 'success',
  POST: 'primary',
  PUT: 'warning',
  DELETE: 'danger',
}

function methodTone(method: string): Tone {
  return METHOD_TONES[method] ?? 'neutral'
}

function statusTone(statusCode: number): Tone {
  if (statusCode >= 500) return 'danger'
  if (statusCode >= 400) return 'warning'
  if (statusCode >= 300) return 'info'
  return 'success'
}

function recordResultTone(row: HttpRecordItem): Tone {
  if (row.bizCode && row.bizCode !== 'OK') return 'danger'
  return statusTone(row.statusCode)
}

function prettyJSON(value: string): string {
  if (!value) return ''
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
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
  const [params, updateParams] = useListParams<HttpRecordListParams>(defaults)
  const [filters, setFilters] = useState<HttpRecordFilters>(() => ({
    keyword: params.keyword,
    method: params.method,
    statusClass: params.statusClass,
    timeRange: [new Date(params.startTime), new Date(params.endTime)],
  }))
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  useEffect(() => {
    setFilters({
      keyword: params.keyword,
      method: params.method,
      statusClass: params.statusClass,
      timeRange: [new Date(params.startTime), new Date(params.endTime)],
    })
  }, [params.keyword, params.method, params.statusClass, params.startTime, params.endTime])

  useEffect(() => {
    const keyword = filters.keyword.trim()
    if (keyword === params.keyword) return
    const timer = window.setTimeout(() => {
      updateParams({ keyword }, { resetPage: true })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [filters.keyword, params.keyword, updateParams])

  const query = useQuery({
    queryKey: ['http-records', params],
    queryFn: () =>
      getHttpRecordPage({
        page: params.page,
        pageSize: params.pageSize,
        keyword: params.keyword || undefined,
        method: params.method || undefined,
        statusClass: params.statusClass || undefined,
        startTime: params.startTime,
        endTime: params.endTime,
      }),
    placeholderData: keepPreviousData,
  })
  const detailQuery = useQuery({
    queryKey: ['http-record-detail', detailId],
    queryFn: () => getHttpRecordDetail(detailId ?? ''),
    enabled: detailOpen && detailId !== null,
  })
  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0

  function applyFilters(next: HttpRecordFilters) {
    const nextValues = {
      keyword: next.keyword.trim(),
      method: next.method,
      statusClass: next.statusClass,
      startTime: next.timeRange[0].getTime(),
      endTime: next.timeRange[1].getTime(),
    }
    const unchanged =
      nextValues.keyword === params.keyword &&
      nextValues.method === params.method &&
      nextValues.statusClass === params.statusClass &&
      nextValues.startTime === params.startTime &&
      nextValues.endTime === params.endTime
    if (unchanged && params.page === 1) {
      void query.refetch()
      return
    }
    updateParams(nextValues, { resetPage: true })
  }

  function applyFilterPatch(patch: Partial<HttpRecordFilters>) {
    const next = { ...filters, keyword: filters.keyword.trim(), ...patch }
    setFilters(next)
    applyFilters(next)
  }

  function handleSearch() {
    applyFilters({ ...filters, keyword: filters.keyword.trim() })
  }

  function handleReset() {
    const empty: HttpRecordFilters = {
      keyword: '',
      method: '',
      statusClass: '',
      timeRange: todayRange(),
    }
    setFilters(empty)
    applyFilters(empty)
  }

  function openDetail(row: HttpRecordItem) {
    setDetailId(row.id)
    setDetailOpen(true)
  }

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

  const columns: ColumnDef<HttpRecordItem>[] = [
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
              onClick: () => openDetail(row.original),
            },
          ]}
        />
      ),
    },
  ]

  const detail = detailQuery.data

  function renderSection(title: string, truncated: boolean, content: string) {
    return (
      <section className="mt-5">
        <div className="mb-2 flex items-center gap-2">
          <h3 className="text-sm font-medium text-fg">{title}</h3>
          {truncated && <Badge tone="warning">{t('system.httpRecord.drawer.truncated')}</Badge>}
        </div>
        <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-surface-muted p-3.5 font-mono text-xs leading-relaxed break-all whitespace-pre-wrap text-fg">
          {prettyJSON(content) || t('system.httpRecord.drawer.empty')}
        </pre>
      </section>
    )
  }

  function renderDetail(data: HttpRecordDetail) {
    return (
      <div>
        <DescriptionList>
          <DescriptionItem label={t('system.httpRecord.drawer.requestAt')}>
            {formatDateTime(data.requestAt)}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.duration')}>
            {data.durationMs} {t('common.unit.ms')}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.service')}>
            {data.serviceType}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.version')}>
            {data.serviceVersion || t('common.none')}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.method')}>
            <Badge tone={methodTone(data.method)} className="font-mono">
              {data.method}
            </Badge>
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.statusCode')}>
            <Badge tone={statusTone(data.statusCode)}>{data.statusCode}</Badge>
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.bizCode')}>
            {data.bizCode || t('common.none')}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.bizMsg')}>
            {data.bizMsg || t('common.none')}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.clientIp')}>
            {data.clientIp || t('common.none')}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.clientType')}>
            {data.clientType || t('common.none')}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.userId')}>
            {data.userId === '0' ? t('system.httpRecord.drawer.anonymous') : data.userId}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.createdAt')}>
            {formatDateTime(data.createTime)}
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.traceParent')} full>
            <span className="font-mono text-xs break-all">
              {data.traceParent || t('common.none')}
            </span>
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.path')} full>
            <span className="font-mono text-xs break-all">{data.path}</span>
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.route')} full>
            <span className="font-mono text-xs break-all">{data.route || t('common.none')}</span>
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.query')} full>
            <span className="font-mono text-xs break-all">{data.query || t('common.none')}</span>
          </DescriptionItem>
          <DescriptionItem label={t('system.httpRecord.drawer.userAgent')} full>
            <span className="font-mono text-xs break-all">
              {data.userAgent || t('common.none')}
            </span>
          </DescriptionItem>
        </DescriptionList>

        {renderSection(t('system.httpRecord.drawer.requestHeaders'), false, data.requestHeaders)}
        {renderSection(
          t('system.httpRecord.drawer.requestBody'),
          data.requestBodyTruncated,
          data.requestBody,
        )}
        {renderSection(
          t('system.httpRecord.drawer.responseBody'),
          data.responseBodyTruncated,
          data.responseBody,
        )}
      </div>
    )
  }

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
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.httpRecord.searchPlaceholder')}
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
        <Select
          aria-label={t('system.httpRecord.columns.method')}
          className="w-36"
          value={filters.method}
          onValueChange={(value) => applyFilterPatch({ method: value })}
          options={methodOptions}
        />
        <Select
          aria-label={t('common.field.status')}
          className="w-36"
          value={filters.statusClass}
          onValueChange={(value) => applyFilterPatch({ statusClass: value })}
          options={statusClassOptions}
        />
        <DateTimeRangePicker
          value={filters.timeRange}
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

      <Drawer
        open={detailOpen}
        onOpenChange={setDetailOpen}
        title={t('system.httpRecord.drawer.title')}
        size="xl"
      >
        {detailQuery.isPending ? (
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
          renderDetail(detail)
        ) : null}
      </Drawer>
    </div>
  )
}
