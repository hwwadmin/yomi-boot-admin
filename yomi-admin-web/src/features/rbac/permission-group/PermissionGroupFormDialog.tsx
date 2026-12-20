import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { FormDialog } from '@/components/admin/form-dialog'
import { FormField } from '@/components/admin/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { createPermissionGroup, updatePermissionGroup } from '@/features/rbac/permission-group/api'
import {
  createPermissionGroupSchema,
  type GroupForm,
} from '@/features/rbac/permission-group/schema'
import { useFieldId } from '@/hooks/useFieldId'
import { useFormDialog } from '@/hooks/useFormDialog'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionGroupItem } from '@/api/types'

export interface PermissionGroupFormDialogProps {
  editing: PermissionGroupItem | null
  onClose: () => void
}

export function PermissionGroupFormDialog({ editing, onClose }: PermissionGroupFormDialogProps) {
  const { t } = useTranslation()
  const fieldId = useFieldId()
  const isEdit = editing !== null

  const schema = useMemo(() => createPermissionGroupSchema(t), [t])

  const { form, pending, onSubmit } = useFormDialog<GroupForm>({
    schema,
    defaultValues: editing
      ? { code: editing.code, name: editing.name, remark: editing.remark }
      : { code: '', name: '', remark: '' },
    mutationFn: (values, idempotencyKey) => {
      if (editing) {
        return updatePermissionGroup({
          id: editing.id,
          name: values.name.trim(),
          remark: values.remark.trim(),
        })
      }
      return createPermissionGroup(
        {
          code: values.code.trim(),
          name: values.name.trim(),
          remark: values.remark.trim(),
        },
        idempotencyKey,
      )
    },
    successMessage: t(
      isEdit ? 'system.permissionGroup.saveSuccess' : 'system.permissionGroup.createSuccess',
    ),
    invalidateKeys: [
      queryKeys.permissionGroups.root,
      queryKeys.permissionGroups.all,
      queryKeys.auth.profileRoot,
    ],
    onClose,
  })

  const {
    register,
    formState: { errors },
  } = form

  return (
    <FormDialog
      onClose={onClose}
      title={t(
        isEdit
          ? 'system.permissionGroup.dialog.editTitle'
          : 'system.permissionGroup.dialog.createTitle',
      )}
      size="md"
      submitting={pending}
      onSubmit={onSubmit}
    >
      <FormField
        label={t('system.permissionGroup.dialog.code')}
        htmlFor={fieldId('code')}
        required
        error={errors.code?.message}
      >
        <Input
          id={fieldId('code')}
          disabled={isEdit}
          inputClassName="font-mono"
          placeholder={t('system.permissionGroup.dialog.codePlaceholder')}
          maxLength={32}
          invalid={Boolean(errors.code)}
          {...register('code')}
        />
      </FormField>
      <FormField
        label={t('system.permissionGroup.dialog.name')}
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
