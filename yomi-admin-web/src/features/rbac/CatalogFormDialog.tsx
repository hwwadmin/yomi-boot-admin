import { useTranslation } from 'react-i18next'

import { FormDialog } from '@/components/admin/form-dialog'
import { FormField } from '@/components/admin/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { useFieldId } from '@/hooks/useFieldId'
import { useFormDialog, type UseFormDialogOptions } from '@/hooks/useFormDialog'

import type { CatalogForm } from './catalogSchema'

interface CatalogFormDialogProps extends Pick<
  UseFormDialogOptions<CatalogForm>,
  'schema' | 'successMessage' | 'invalidateKeys' | 'onClose'
> {
  editing: (CatalogForm & { id: string }) | null
  title: string
  codeLabel: string
  codePlaceholder: string
  nameLabel: string
  create: (data: CatalogForm, idempotencyKey: string) => Promise<unknown>
  update: (data: Omit<CatalogForm, 'code'> & { id: string }) => Promise<unknown>
}

// 角色和权限组共用编码、名称和备注。创建时提交编码和幂等键，编辑时只更新名称和备注。
export function CatalogFormDialog({
  editing,
  title,
  codeLabel,
  codePlaceholder,
  nameLabel,
  create,
  update,
  ...options
}: CatalogFormDialogProps) {
  const { t } = useTranslation()
  const fieldId = useFieldId()
  const { form, pending, onSubmit } = useFormDialog<CatalogForm>({
    ...options,
    defaultValues: editing
      ? { code: editing.code, name: editing.name, remark: editing.remark }
      : { code: '', name: '', remark: '' },
    mutationFn: (values, idempotencyKey) => {
      const fields = { name: values.name.trim(), remark: values.remark.trim() }
      return editing
        ? update({ id: editing.id, ...fields })
        : create({ code: values.code.trim(), ...fields }, idempotencyKey)
    },
  })
  const {
    register,
    formState: { errors },
  } = form

  return (
    <FormDialog
      onClose={options.onClose}
      title={title}
      size="md"
      submitting={pending}
      onSubmit={onSubmit}
    >
      <FormField label={codeLabel} htmlFor={fieldId('code')} required error={errors.code?.message}>
        <Input
          id={fieldId('code')}
          disabled={editing !== null}
          inputClassName="font-mono"
          placeholder={codePlaceholder}
          maxLength={32}
          invalid={Boolean(errors.code)}
          {...register('code')}
        />
      </FormField>
      <FormField label={nameLabel} htmlFor={fieldId('name')} required error={errors.name?.message}>
        <Input
          id={fieldId('name')}
          maxLength={32}
          invalid={Boolean(errors.name)}
          {...register('name')}
        />
      </FormField>
      <FormField
        label={t('common.field.remark')}
        htmlFor={fieldId('remark')}
        error={errors.remark?.message}
      >
        <Textarea
          id={fieldId('remark')}
          rows={3}
          maxLength={255}
          invalid={Boolean(errors.remark)}
          {...register('remark')}
        />
      </FormField>
    </FormDialog>
  )
}
