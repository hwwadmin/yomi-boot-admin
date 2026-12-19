import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import {
  createPermissionGroup,
  updatePermissionGroup,
} from '@/features/system-permission-group/api'
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey'
import { toast } from '@/lib/toast'
import type { PermissionGroupItem } from '@/api/types'

export interface PermissionGroupFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: PermissionGroupItem | null
  onSaved: () => void
}

export function PermissionGroupFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: PermissionGroupFormDialogProps) {
  const { t } = useTranslation()
  const idPrefix = useId()
  const idempotency = useIdempotencyKey()
  const isEdit = editing !== null

  const schema = useMemo(
    () =>
      z.object({
        code: z
          .string()
          .trim()
          .min(1, t('system.permissionGroup.validation.codeRequired'))
          .max(32, t('validation.tooLong'))
          .regex(/^[a-z][a-z0-9_]{2,31}$/, t('validation.roleCodePattern')),
        name: z
          .string()
          .trim()
          .min(1, t('system.permissionGroup.validation.nameRequired'))
          .max(32, t('validation.tooLong')),
        remark: z.string().max(255, t('validation.tooLong')),
      }),
    [t],
  )

  type GroupForm = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GroupForm>({
    resolver: zodResolver(schema),
    defaultValues: { code: '', name: '', remark: '' },
    mode: 'onTouched',
  })

  useEffect(() => {
    if (!open) return
    idempotency.reset()
    reset(
      editing
        ? { code: editing.code, name: editing.name, remark: editing.remark }
        : { code: '', name: '', remark: '' },
    )
  }, [open, editing, reset, idempotency])

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (editing) {
        await updatePermissionGroup({
          id: editing.id,
          name: values.name.trim(),
          remark: values.remark.trim(),
        })
        toast.success(t('system.permissionGroup.saveSuccess'))
      } else {
        await createPermissionGroup(
          {
            code: values.code.trim(),
            name: values.name.trim(),
            remark: values.remark.trim(),
          },
          idempotency.get(),
        )
        idempotency.clear()
        toast.success(t('system.permissionGroup.createSuccess'))
      }
      onOpenChange(false)
      onSaved()
    } catch {
      // 失败保留弹窗内容与幂等键
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t(
        isEdit
          ? 'system.permissionGroup.dialog.editTitle'
          : 'system.permissionGroup.dialog.createTitle',
      )}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {t('common.action.cancel')}
          </Button>
          <Button variant="primary" loading={isSubmitting} onClick={() => void onSubmit()}>
            {t('common.action.confirm')}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <input type="submit" hidden />
        <FormField
          label={t('system.permissionGroup.dialog.code')}
          htmlFor={`${idPrefix}-code`}
          required
          error={errors.code?.message}
        >
          <Input
            id={`${idPrefix}-code`}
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
          htmlFor={`${idPrefix}-name`}
          required
          error={errors.name?.message}
        >
          <Input
            id={`${idPrefix}-name`}
            maxLength={32}
            invalid={Boolean(errors.name)}
            {...register('name')}
          />
        </FormField>
        <FormField
          label={t('common.field.remark')}
          htmlFor={`${idPrefix}-remark`}
          error={errors.remark?.message}
        >
          <Textarea
            id={`${idPrefix}-remark`}
            rows={3}
            maxLength={255}
            invalid={Boolean(errors.remark)}
            {...register('remark')}
          />
        </FormField>
      </form>
    </Dialog>
  )
}
