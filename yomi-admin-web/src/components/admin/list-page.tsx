import type { ReactNode } from 'react'

import type { ColumnDef } from '@tanstack/react-table'

import { DataTable, type DataTablePagination } from '@/components/admin/data-table'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { QueryErrorState } from '@/components/admin/query-error-state'

export interface ListPageQuery {
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

export interface ListPageProps<TData> {
  query: ListPageQuery
  columns: ColumnDef<TData>[]
  data: TData[]
  pagination: DataTablePagination
  getRowId?: (row: TData) => string
  filters?: ReactNode
  actions?: ReactNode
  onSearch?: () => void
  onReset?: () => void
  children?: ReactNode
}

/** 列表页脚手架：工具栏 + 加载失败态 + 数据表格 + 弹窗插槽 */
export function ListPage<TData>({
  query,
  columns,
  data,
  pagination,
  getRowId,
  filters,
  actions,
  onSearch,
  onReset,
  children,
}: ListPageProps<TData>) {
  return (
    <div>
      <ListToolbar
        onSearch={onSearch ?? (() => void query.refetch())}
        onReset={onReset}
        actions={actions}
      >
        {filters}
      </ListToolbar>

      {query.isError ? (
        <QueryErrorState onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : (
        <DataTable
          columns={columns}
          data={data}
          loading={query.isFetching}
          getRowId={getRowId}
          pagination={pagination}
        />
      )}

      {children}
    </div>
  )
}
