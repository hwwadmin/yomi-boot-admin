import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { FormDialog } from '@/components/admin/form-dialog'
import { FormField } from '@/components/admin/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { createRole, updateRole } from '@/features/rbac/role/api'
import { createRoleSchema, type RoleForm } from '@/features/rbac/role/schema'
import { useFieldId } from '@/hooks/useFieldId'
import { useFormDialog } from '@/hooks/useFormDialog'
import { queryKeys } from '@/lib/queryKeys'
import type { RoleItem } from '@/api/types'

export interface RoleFormDialogProps {
  editing: RoleItem | null
  onClose: () => void
}

export function RoleFormDialog({ editing, onClose }: RoleFormDialogProps) {
  const { t } = useTranslation()
  const fieldId = useFieldId()
  const isEdit = editing !== null

  const schema = useMemo(() => createRoleSchema(t), [t])

  const { form, pending, onSubmit } = useFormDialog<RoleForm>({
    schema,
    defaultValues: editing
      ? { code: editing.code, name: editing.name, remark: editing.remark }
      : { code: '', name: '', remark: '' },
    mutationFn: (values, idempotencyKey) => {
      if (editing) {
        return updateRole({
          id: editing.id,
          name: values.name.trim(),
          remark: values.remark.trim(),
        })
      }
      return createRole(
        {
          code: values.code.trim(),
          name: values.name.trim(),
          remark: values.remark.trim(),
        },
        idempotencyKey,
      )
    },
    successMessage: t(isEdit ? 'system.role.saveSuccess' : 'system.role.createSuccess'),
    invalidateKeys: [queryKeys.roles.root, queryKeys.auth.profileRoot],
    onClose,
  })

  const {
    register,
    formState: { errors },
  } = form

  return (
    <FormDialog
      onClose={onClose}
      title={t(isEdit ? 'system.role.dialog.editTitle' : 'system.role.dialog.createTitle')}
      size="md"
      submitting={pending}
      onSubmit={onSubmit}
    >
      <FormField
        label={t('system.role.dialog.code')}
        htmlFor={fieldId('code')}
        required
        error={errors.code?.message}
      >
        <Input
          id={fieldId('code')}
          disabled={isEdit}
          inputClassName="font-mono"
          placeholder={t('system.role.dialog.codePlaceholder')}
          maxLength={32}
          invalid={Boolean(errors.code)}
          {...register('code')}
        />
      </FormField>
      <FormField
        label={t('system.role.dialog.name')}
        htmlFor={fieldId('name')}
        required
        error={errors.name?.message}
      >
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
