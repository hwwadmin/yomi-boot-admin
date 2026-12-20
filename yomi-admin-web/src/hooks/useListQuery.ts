import {
  keepPreviousData,
  useQuery,
  type QueryKey,
  type UseQueryResult,
} from '@tanstack/react-query'

import type { DataTablePagination } from '@/components/admin/data-table'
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

  return { params, updateParams, query, items, total, pagination }
}
