import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { RadioGroup, RadioOption } from '@/components/ui/radio-group'
import { Select } from '@/components/ui/select'
import { createPermission, updatePermission } from '@/features/system-permission/api'
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey'
import { toast } from '@/lib/toast'
import type { PermissionItem } from '@/api/types'

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const

export interface PermissionFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: PermissionItem | null
  onSaved: () => void
}

export function PermissionFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: PermissionFormDialogProps) {
  const { t } = useTranslation()
  const idPrefix = useId()
  const idempotency = useIdempotencyKey()
  const isEdit = editing !== null

  const schema = useMemo(
    () =>
      z
        .object({
          type: z.enum(['MENU', 'API']),
          code: z
            .string()
            .trim()
            .min(1, t('system.permission.validation.codeRequired'))
            .min(3, t('validation.permissionCodePattern'))
            .max(96, t('validation.tooLong'))
            .regex(/^[a-z][a-z0-9_]*(?::[a-z][a-z0-9_]*)*$/, t('validation.permissionCodePattern')),
          name: z
            .string()
            .trim()
            .min(1, t('system.permission.validation.nameRequired'))
            .max(32, t('validation.tooLong')),
          uiPath: z
            .string()
            .trim()
            .max(191, t('validation.tooLong'))
            .refine((value) => !/\s/.test(value), t('validation.noWhitespace')),
          httpMethod: z.string(),
          httpPath: z
            .string()
            .trim()
            .max(191, t('validation.tooLong'))
            .refine((value) => !/\s/.test(value), t('validation.noWhitespace')),
          remark: z.string().max(255, t('validation.tooLong')),
        })
        .superRefine((values, ctx) => {
          if (values.type === 'MENU') {
            if (!values.uiPath) {
              ctx.addIssue({
                code: 'custom',
                path: ['uiPath'],
                message: t('system.permission.validation.uiPathRequired'),
              })
            } else if (!values.uiPath.startsWith('/')) {
              ctx.addIssue({
                code: 'custom',
                path: ['uiPath'],
                message: t('system.permission.validation.uiPathPrefix'),
              })
            }
            return
          }
          if (!values.httpMethod) {
            ctx.addIssue({
              code: 'custom',
              path: ['httpMethod'],
              message: t('system.permission.validation.httpMethodRequired'),
            })
          }
          if (!values.httpPath) {
            ctx.addIssue({
              code: 'custom',
              path: ['httpPath'],
              message: t('system.permission.validation.httpPathRequired'),
            })
          } else if (!values.httpPath.startsWith('/')) {
            ctx.addIssue({
              code: 'custom',
              path: ['httpPath'],
              message: t('system.permission.validation.httpPathPrefix'),
            })
          }
        }),
    [t],
  )

  type PermissionForm = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    clearErrors,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PermissionForm>({
    resolver: zodResolver(schema),
    defaultValues: {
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

  useEffect(() => {
    if (!open) return
    idempotency.reset()
    reset(
      editing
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
    )
  }, [open, editing, reset, idempotency])

  function handleTypeChange(next: string) {
    setValue('type', next as 'MENU' | 'API')
    clearErrors(['uiPath', 'httpMethod', 'httpPath'])
  }

  const onSubmit = handleSubmit(async (values) => {
    const resource =
      values.type === 'MENU'
        ? { uiPath: values.uiPath.trim(), httpMethod: '', httpPath: '' }
        : { uiPath: '', httpMethod: values.httpMethod, httpPath: values.httpPath.trim() }
    const payload = {
      name: values.name.trim(),
      ...resource,
      remark: values.remark.trim(),
    }
    try {
      if (editing) {
        await updatePermission({ id: editing.id, ...payload })
        toast.success(t('system.permission.saveSuccess'))
      } else {
        await createPermission(
          { code: values.code.trim(), type: values.type, ...payload },
          idempotency.get(),
        )
        idempotency.clear()
        toast.success(t('system.permission.createSuccess'))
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
        isEdit ? 'system.permission.dialog.editTitle' : 'system.permission.dialog.createTitle',
      )}
      size="xl"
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
