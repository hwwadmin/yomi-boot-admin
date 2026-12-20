import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { DescriptionItem, DescriptionList } from '@/components/admin/description-list'
import { DialogBodySkeleton } from '@/components/admin/dialog-body-skeleton'
import { QueryErrorState } from '@/components/admin/query-error-state'
import { Badge, StatusDot } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { getParamDetail } from '@/features/system-param/api'
import { PARAM_VALUE_TYPE_KEYS } from '@/features/system-param/constants'
import { formatDateTime } from '@/lib/datetime'
import { queryKeys } from '@/lib/queryKeys'
import type { ParamItem } from '@/api/types'

export interface ParamDetailDialogProps {
  param: ParamItem
  onClose: () => void
}

export function ParamDetailDialog({ param, onClose }: ParamDetailDialogProps) {
  const { t } = useTranslation()
  const query = useQuery({
    queryKey: queryKeys.params.detail(param.id),
    queryFn: ({ signal }) => getParamDetail(param.id, signal),
    staleTime: 0,
  })
  const detail = query.data

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t('system.param.detail.title')}
      size="2xl"
    >
      {query.isError ? (
        <QueryErrorState
          embedded
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : query.isPending ? (
        <DialogBodySkeleton rows={6} />
      ) : detail ? (
        <DescriptionList>
          <DescriptionItem label={t('system.param.dialog.name')}>{detail.name}</DescriptionItem>
          <DescriptionItem label={t('system.param.dialog.key')}>
            <span className="font-mono text-caption break-all">{detail.key}</span>
          </DescriptionItem>
          <DescriptionItem label={t('system.param.dialog.valueType')}>
            <Badge tone={detail.valueType === 'JSON' ? 'info' : 'neutral'}>
              {t(PARAM_VALUE_TYPE_KEYS[detail.valueType])}
            </Badge>
          </DescriptionItem>
          <DescriptionItem label={t('common.field.status')}>
            <StatusDot tone={detail.status === 'ENABLED' ? 'success' : 'neutral'}>
              {t(detail.status === 'ENABLED' ? 'common.status.enabled' : 'common.status.disabled')}
            </StatusDot>
          </DescriptionItem>
          <DescriptionItem label={t('system.param.dialog.value')} full>
            <pre className="max-h-60 overflow-auto rounded-lg border border-divider bg-input px-3 py-2 font-mono text-caption leading-5 break-all whitespace-pre-wrap text-table-fg">
              {detail.value || t('common.none')}
            </pre>
          </DescriptionItem>
          <DescriptionItem label={t('common.field.remark')} full>
            {detail.remark || t('common.none')}
          </DescriptionItem>
          <DescriptionItem label={t('common.field.createdAt')}>
            {formatDateTime(detail.createTime)}
          </DescriptionItem>
          <DescriptionItem label={t('common.field.updatedAt')}>
            {formatDateTime(detail.updateTime)}
          </DescriptionItem>
        </DescriptionList>
      ) : null}
    </Dialog>
  )
}
