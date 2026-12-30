import {
  keepPreviousData,
  useQuery,
  type QueryKey,
  type UseQueryResult,
} from '@tanstack/react-query'

import type { DataTablePagination } from '@/components/admin/data-table'
import type { DebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { useListPagination, type ListPageParams } from '@/hooks/useListPagination'
import type { PageData } from '@/lib/http'

export interface UseListQueryOptions<TParams extends ListPageParams, TItem> {
  defaults: TParams
  parsers?: ListParamParsers<TParams>
  queryKey: (params: TParams) => QueryKey
  queryFn: (params: TParams, signal: AbortSignal) => Promise<PageData<TItem>>
}

export interface UseListQueryResult<TParams extends ListPageParams, TItem> {
  params: TParams
  updateParams: (patch: Partial<TParams>, options?: { resetPage?: boolean }) => void
  query: UseQueryResult<PageData<TItem>, Error>
  items: TItem[]
  total: number
  pagination: DataTablePagination
  search: (...inputs: DebouncedFilterInput[]) => void
  resetFilters: (...inputs: DebouncedFilterInput[]) => void
}

/** 列表页数据层：URL 筛选参数、分页查询、缓存刷新策略与表格分页入参 */
export function useListQuery<TParams extends ListPageParams, TItem>({
  defaults,
  parsers,
  queryKey,
  queryFn,
}: UseListQueryOptions<TParams, TItem>): UseListQueryResult<TParams, TItem> {
  const [params, updateParams] = useListParams<TParams>(defaults, parsers)
  const query = useQuery({
    queryKey: queryKey(params),
    queryFn: ({ signal }) => queryFn(params, signal),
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

  function search(...inputs: DebouncedFilterInput[]) {
    // 每个输入都要提交，避免第一个字段变更后跳过其余字段。
    let changed = false
    for (const input of inputs) {
      if (input.submit()) changed = true
    }
    if (!changed) void query.refetch()
  }

  function resetFilters(...inputs: DebouncedFilterInput[]) {
    // URL 尚未写入的草稿也要清除，保留用户选择的每页条数。
    for (const input of inputs) input.setValue('')
    updateParams({ ...defaults, pageSize: params.pageSize }, { resetPage: true })
  }

  return { params, updateParams, query, items, total, pagination, search, resetFilters }
}
