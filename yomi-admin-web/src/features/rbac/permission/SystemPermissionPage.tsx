import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus, Search } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { DataTable } from '@/components/admin/data-table'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { ListToolbar } from '@/components/admin/list-toolbar'
import { Can } from '@/components/admin/can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, type SelectOption } from '@/components/ui/select'
import { getPermissionPage } from '@/features/rbac/permission/api'
import { PermissionFormDialog } from '@/features/rbac/permission/PermissionFormDialog'
import { createPermissionColumns } from '@/features/rbac/permission/permissionColumns'
import { usePermissionActions } from '@/features/rbac/permission/usePermissionActions'
import { useDebouncedFilterInput } from '@/hooks/useDebouncedFilterInput'
import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import { usePageBounds } from '@/hooks/usePageBounds'
import { usePermissions } from '@/app/permissions'
import {
  createEnumParamParser,
  normalizeStatus,
  parsePageSizeParam,
  parseStatusParam,
} from '@/lib/listParsers'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionItem, PermissionType, Status } from '@/api/types'

type PermissionListParams = {
  page: number
  pageSize: number
  keyword: string
  type: PermissionType | ''
  status: Status | ''
}

const DEFAULT_PARAMS: PermissionListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  type: '',
  status: '',
}

const parsePermissionType = createEnumParamParser<PermissionType>(['MENU', 'API'])

const PERMISSION_PARSERS: ListParamParsers<PermissionListParams> = {
  pageSize: parsePageSizeParam,
  type: parsePermissionType,
  status: parseStatusParam,
}

type PermissionDialogState = { editing: PermissionItem | null } | null

export function SystemPermissionPage() {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<PermissionListParams>(
    DEFAULT_PARAMS,
    PERMISSION_PARSERS,
  )
  const [formDialog, setFormDialog] = useState<PermissionDialogState>(null)

  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )

  const query = useQuery({
    queryKey: queryKeys.permissions.list(params),
    queryFn: ({ signal }) =>
      getPermissionPage(
        {
          page: params.page,
          pageSize: params.pageSize,
          keyword: params.keyword || undefined,
          type: params.type || undefined,
          status: params.status || undefined,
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

  const { pendingStatusId, deletingId, handleStatusChange, handleDelete } = usePermissionActions({
    items,
    page: params.page,
    onPageChange: (page) => updateParams({ page }),
  })

  function handleReset() {
    keywordFilter.setValue('')
    updateParams({ keyword: '', type: '', status: '' }, { resetPage: true })
  }

  const handleEdit = useCallback(
    (permission: PermissionItem) => setFormDialog({ editing: permission }),
    [],
  )

  const typeOptions: SelectOption[] = [
    { value: '', label: t('system.permission.allTypes') },
    { value: 'MENU', label: t('system.permission.type.menu') },
    { value: 'API', label: t('system.permission.type.api') },
  ]
  const statusOptions: SelectOption[] = [
    { value: '', label: t('system.permission.allStatus') },
    { value: 'ENABLED', label: t('common.status.enabled') },
    { value: 'DISABLED', label: t('common.status.disabled') },
  ]

  const columns = useMemo(
    () =>
      createPermissionColumns({
        t,
        can,
        pendingStatusId,
        deletingId,
        onStatusChange: handleStatusChange,
        onEdit: handleEdit,
        onDelete: handleDelete,
      }),
    [t, can, pendingStatusId, deletingId, handleStatusChange, handleEdit, handleDelete],
  )

  return (
    <div>
      <ListToolbar
        onReset={handleReset}
        actions={
          <>
            <Can permission="system:permission:create">
              <Button variant="primary" onClick={() => setFormDialog({ editing: null })}>
                <Plus className="size-4" aria-hidden="true" />
                {t('system.permission.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.permission.searchPlaceholder')}
          value={keywordFilter.value}
          onChange={(event) => keywordFilter.setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') keywordFilter.submit()
          }}
          onClear={keywordFilter.clear}
        />
        <Select
          aria-label={t('common.field.type')}
          className="w-40"
          value={params.type}
          onValueChange={(value) =>
            updateParams({ type: parsePermissionType(value) ?? '' }, { resetPage: true })
          }
          options={typeOptions}
        />
        <Select
          aria-label={t('common.field.status')}
          className="w-40"
          value={params.status}
          onValueChange={(value) =>
            updateParams({ status: normalizeStatus(value) }, { resetPage: true })
          }
          options={statusOptions}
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

      {formDialog && (
        <PermissionFormDialog editing={formDialog.editing} onClose={() => setFormDialog(null)} />
      )}
    </div>
  )
}
