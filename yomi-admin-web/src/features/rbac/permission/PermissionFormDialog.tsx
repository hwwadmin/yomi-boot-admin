import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { RadioGroup, RadioOption } from '@/components/ui/radio-group'
import { Select } from '@/components/ui/select'
import { createPermission, updatePermission } from '@/features/rbac/permission/api'
import { createPermissionSchema, type PermissionForm } from '@/features/rbac/permission/schema'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey'
import { queryKeys } from '@/lib/queryKeys'
import type { PermissionItem } from '@/api/types'

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const

export interface PermissionFormDialogProps {
  editing: PermissionItem | null
  onClose: () => void
}

export function PermissionFormDialog({ editing, onClose }: PermissionFormDialogProps) {
  const { t } = useTranslation()
  const idPrefix = useId()
  const idempotency = useIdempotencyKey()
  const [submitting, setSubmitting] = useState(false)
  const isEdit = editing !== null

  const schema = useMemo(() => createPermissionSchema(t), [t])

  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm<PermissionForm>({
    resolver: zodResolver(schema),
    defaultValues: editing
      ? {
          type: editing.type,
          code: editing.code,
          name: editing.name,
          uiPath: editing.uiPath ?? '',
          httpMethod: editing.httpMethod || 'GET',
          httpPath: editing.httpPath ?? '',
          remark: editing.remark,
        }
      : {
          type: 'MENU',
          code: '',
          name: '',
          uiPath: '',
          httpMethod: 'GET',
          httpPath: '',
          remark: '',
        },
    mode: 'onTouched',
  })

  const type = watch('type')

  function handleTypeChange(next: string) {
    setValue('type', next as 'MENU' | 'API')
    clearErrors(['uiPath', 'httpMethod', 'httpPath'])
  }

  const saveMutation = useApiMutation({
    mutationFn: (values: PermissionForm) => {
      const resource =
        values.type === 'MENU'
          ? { uiPath: values.uiPath.trim(), httpMethod: '', httpPath: '' }
          : { uiPath: '', httpMethod: values.httpMethod, httpPath: values.httpPath.trim() }
      const payload = {
        name: values.name.trim(),
        ...resource,
        remark: values.remark.trim(),
      }
      if (editing) {
        return updatePermission({ id: editing.id, ...payload })
      }
      return createPermission(
        { code: values.code.trim(), type: values.type, ...payload },
        idempotency.get(),
      )
    },
    successMessage: t(isEdit ? 'system.permission.saveSuccess' : 'system.permission.createSuccess'),
    invalidateKeys: [
      queryKeys.permissions.root,
      queryKeys.permissions.all,
      queryKeys.auth.profileRoot,
    ],
    onSuccess: () => {
      idempotency.clear()
      onClose()
    },
  })

  const onSubmit = handleSubmit((values) => {
    if (submitting) return
    setSubmitting(true)
    saveMutation.mutate(values, {
      onSettled: () => {
        setSubmitting(false)
      },
    })
  })

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={t(
        isEdit ? 'system.permission.dialog.editTitle' : 'system.permission.dialog.createTitle',
      )}
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t('common.action.cancel')}
          </Button>
          <Button
            variant="primary"
            loading={saveMutation.isPending || submitting}
            onClick={() => void onSubmit()}
          >
            {t('common.action.confirm')}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <input type="submit" hidden disabled={saveMutation.isPending || submitting} />
        <FormField label={t('system.permission.dialog.type')} required>
          <RadioGroup value={type} onValueChange={handleTypeChange} disabled={isEdit}>
            <RadioOption value="MENU" disabled={isEdit} label={t('system.permission.type.menu')} />
            <RadioOption value="API" disabled={isEdit} label={t('system.permission.type.api')} />
          </RadioGroup>
        </FormField>

        <FormField
          label={t('system.permission.dialog.code')}
          htmlFor={`${idPrefix}-code`}
          required
          error={errors.code?.message}
        >
          <Input
            id={`${idPrefix}-code`}
            disabled={isEdit}
            inputClassName="font-mono"
            placeholder={t('system.permission.dialog.codePlaceholder')}
            maxLength={96}
            invalid={Boolean(errors.code)}
            {...register('code')}
          />
        </FormField>

        <FormField
          label={t('system.permission.dialog.name')}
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

        {type === 'MENU' ? (
          <FormField
            label={t('system.permission.dialog.uiPath')}
            htmlFor={`${idPrefix}-ui-path`}
            required
            error={errors.uiPath?.message}
          >
            <Input
              id={`${idPrefix}-ui-path`}
              inputClassName="font-mono"
              placeholder={t('system.permission.dialog.uiPathPlaceholder')}
              maxLength={191}
              invalid={Boolean(errors.uiPath)}
              {...register('uiPath')}
            />
          </FormField>
        ) : (
          <>
            <FormField
              label={t('system.permission.dialog.httpMethod')}
              htmlFor={`${idPrefix}-http-method`}
              required
              error={errors.httpMethod?.message}
            >
              <Select
                aria-label={t('system.permission.dialog.httpMethod')}
                id={`${idPrefix}-http-method`}
                value={watch('httpMethod')}
                onValueChange={(value) => setValue('httpMethod', value)}
                options={HTTP_METHODS.map((method) => ({ value: method, label: method }))}
                invalid={Boolean(errors.httpMethod)}
              />
            </FormField>
            <FormField
              label={t('system.permission.dialog.httpPath')}
              htmlFor={`${idPrefix}-http-path`}
              required
              hint={t('system.permission.dialog.httpPathHint')}
              error={errors.httpPath?.message}
            >
              <Input
                id={`${idPrefix}-http-path`}
                inputClassName="font-mono"
                placeholder={t('system.permission.dialog.httpPathPlaceholder')}
                maxLength={191}
                invalid={Boolean(errors.httpPath)}
                {...register('httpPath')}
              />
            </FormField>
          </>
        )}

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
