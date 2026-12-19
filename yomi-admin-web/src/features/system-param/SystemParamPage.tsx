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
import { getParamPage } from '@/features/system-param/api'
import { PARAM_VALUE_TYPES, PARAM_VALUE_TYPE_KEYS } from '@/features/system-param/constants'
import { ParamFormDialog } from '@/features/system-param/ParamFormDialog'
import { createParamColumns } from '@/features/system-param/paramColumns'
import { useParamActions } from '@/features/system-param/useParamActions'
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
import type { ParamItem, ParamValueType, Status } from '@/api/types'

type ParamListParams = {
  page: number
  pageSize: number
  keyword: string
  valueType: ParamValueType | ''
  status: Status | ''
}

const DEFAULT_PARAMS: ParamListParams = {
  page: 1,
  pageSize: 10,
  keyword: '',
  valueType: '',
  status: '',
}

const parseParamValueType = createEnumParamParser<ParamValueType>(PARAM_VALUE_TYPES)

const PARAM_PARSERS: ListParamParsers<ParamListParams> = {
  pageSize: parsePageSizeParam,
  valueType: parseParamValueType,
  status: parseStatusParam,
}

type ParamDialogState = { editing: ParamItem | null } | null

export function SystemParamPage() {
  const { t } = useTranslation()
  const { can } = usePermissions()
  const [params, updateParams] = useListParams<ParamListParams>(DEFAULT_PARAMS, PARAM_PARSERS)
  const [formDialog, setFormDialog] = useState<ParamDialogState>(null)

  const keywordFilter = useDebouncedFilterInput(params.keyword, (value) =>
    updateParams({ keyword: value }, { resetPage: true }),
  )

  const query = useQuery({
    queryKey: queryKeys.params.list(params),
    queryFn: ({ signal }) =>
      getParamPage(
        {
          page: params.page,
          pageSize: params.pageSize,
          keyword: params.keyword || undefined,
          valueType: params.valueType || undefined,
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

  const { pendingStatusId, deletingId, handleStatusChange, handleDelete } = useParamActions({
    items,
    page: params.page,
    onPageChange: (page) => updateParams({ page }),
  })

  function handleReset() {
    keywordFilter.setValue('')
    updateParams({ keyword: '', valueType: '', status: '' }, { resetPage: true })
  }

  const handleEdit = useCallback((param: ParamItem) => setFormDialog({ editing: param }), [])

  const valueTypeOptions: SelectOption[] = [
    { value: '', label: t('system.param.allTypes') },
    ...PARAM_VALUE_TYPES.map((type) => ({
      value: type,
      label: t(PARAM_VALUE_TYPE_KEYS[type]),
    })),
  ]
  const statusOptions: SelectOption[] = [
    { value: '', label: t('system.param.allStatus') },
    { value: 'ENABLED', label: t('common.status.enabled') },
    { value: 'DISABLED', label: t('common.status.disabled') },
  ]

  const columns = useMemo(
    () =>
      createParamColumns({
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
            <Can permission="system:param:create">
              <Button variant="primary" onClick={() => setFormDialog({ editing: null })}>
                <Plus className="size-4" aria-hidden="true" />
                {t('system.param.add')}
              </Button>
            </Can>
          </>
        }
      >
        <Input
          className="w-72"
          clearable
          leadingIcon={<Search className="size-4" aria-hidden="true" />}
          placeholder={t('system.param.searchPlaceholder')}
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
          value={params.valueType}
          onValueChange={(value) =>
            updateParams({ valueType: parseParamValueType(value) ?? '' }, { resetPage: true })
          }
          options={valueTypeOptions}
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
        <ParamFormDialog editing={formDialog.editing} onClose={() => setFormDialog(null)} />
      )}
    </div>
  )
}
