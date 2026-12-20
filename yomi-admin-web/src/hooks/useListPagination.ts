import type { DataTablePagination } from '@/components/admin/data-table'
import { usePageBounds } from '@/hooks/usePageBounds'

export interface ListPageParams {
  page: number
  pageSize: number
}

export interface UseListPaginationOptions<TParams extends ListPageParams> {
  params: TParams
  updateParams: (patch: Partial<TParams>) => void
  total: number
  ready: boolean
}

/** 列表页分页构造：URL 参数同步、页码边界回退与 DataTable 分页入参 */
export function useListPagination<TParams extends ListPageParams>({
  params,
  updateParams,
  total,
  ready,
}: UseListPaginationOptions<TParams>): DataTablePagination {
  const { page, pageSize } = params
  const onPageChange = (nextPage: number) => updateParams({ page: nextPage } as Partial<TParams>)
  usePageBounds(page, ready ? total : undefined, pageSize, onPageChange)

  return {
    total,
    page,
    pageSize,
    onPageChange,
    onPageSizeChange: (nextPageSize: number) =>
      updateParams({ pageSize: nextPageSize, page: 1 } as Partial<TParams>),
  }
}
