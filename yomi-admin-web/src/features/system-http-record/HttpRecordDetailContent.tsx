import { useTranslation } from 'react-i18next'

import { DescriptionItem, DescriptionList } from '@/components/admin/description-list'
import { DetailSection } from '@/components/admin/detail-section'
import { Badge } from '@/components/ui/badge'
import { methodTone, prettyJSON, statusTone } from '@/features/system-http-record/httpRecordMeta'
import { formatDateTime } from '@/lib/datetime'
import type { HttpRecordDetail } from '@/api/types'

export interface HttpRecordDetailContentProps {
  detail: HttpRecordDetail
}

export function HttpRecordDetailContent({ detail: data }: HttpRecordDetailContentProps) {
  const { t } = useTranslation()

  function renderSection(title: string, truncated: boolean, content: string) {
    return (
      <DetailSection
        className="mt-5"
        title={
          <span className="flex items-center gap-2">
            {title}
            {truncated && <Badge tone="warning">{t('system.httpRecord.dialog.truncated')}</Badge>}
          </span>
        }
      >
        <pre className="max-h-72 overflow-auto rounded-lg border border-divider bg-input px-3 py-2 font-mono text-caption leading-5 break-all whitespace-pre-wrap text-table-fg">
          {prettyJSON(content) || t('system.httpRecord.dialog.empty')}
        </pre>
      </DetailSection>
    )
  }

  return (
    <div>
      <DescriptionList>
        <DescriptionItem label={t('system.httpRecord.dialog.requestAt')}>
          {formatDateTime(data.requestAt)}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.duration')}>
          {data.durationMs} {t('common.unit.ms')}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.service')}>
          {data.serviceType}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.version')}>
          {data.serviceVersion || t('common.none')}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.method')}>
          <Badge tone={methodTone(data.method)} className="font-mono">
            {data.method}
          </Badge>
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.statusCode')}>
          <Badge tone={statusTone(data.statusCode)}>{data.statusCode}</Badge>
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.bizCode')}>
          {data.bizCode || t('common.none')}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.bizMsg')}>
          {data.bizMsg || t('common.none')}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.clientIp')}>
          {data.clientIp || t('common.none')}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.clientType')}>
          {data.clientType || t('common.none')}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.userId')}>
          {data.userId === '0' ? t('system.httpRecord.dialog.anonymous') : data.userId}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.createdAt')}>
          {formatDateTime(data.createTime)}
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.traceParent')} full>
          <span className="font-mono text-caption break-all text-table-fg">
            {data.traceParent || t('common.none')}
          </span>
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.path')} full>
          <span className="font-mono text-caption break-all text-table-fg">{data.path}</span>
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.route')} full>
          <span className="font-mono text-caption break-all text-table-fg">
            {data.route || t('common.none')}
          </span>
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.query')} full>
          <span className="font-mono text-caption break-all text-table-fg">
            {data.query || t('common.none')}
          </span>
        </DescriptionItem>
        <DescriptionItem label={t('system.httpRecord.dialog.userAgent')} full>
          <span className="font-mono text-caption break-all text-table-fg">
            {data.userAgent || t('common.none')}
          </span>
        </DescriptionItem>
      </DescriptionList>

      {renderSection(t('system.httpRecord.dialog.requestHeaders'), false, data.requestHeaders)}
      {renderSection(
        t('system.httpRecord.dialog.requestBody'),
        data.requestBodyTruncated,
        data.requestBody,
      )}
      {renderSection(
        t('system.httpRecord.dialog.responseBody'),
        data.responseBodyTruncated,
        data.responseBody,
      )}
    </div>
  )
}
