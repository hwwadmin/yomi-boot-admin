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
import { Switch } from '@/components/ui/switch'
import { createParam, updateParam } from '@/features/system-param/api'
import { PARAM_VALUE_TYPES, PARAM_VALUE_TYPE_KEYS } from '@/features/system-param/constants'
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey'
import { toast } from '@/lib/toast'
import type { ParamItem, ParamValueType } from '@/api/types'

const INT64_MAX = 2n ** 63n - 1n
const INT64_MIN = -(2n ** 63n)

export interface ParamFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: ParamItem | null
  onSaved: () => void
}

export function ParamFormDialog({ open, onOpenChange, editing, onSaved }: ParamFormDialogProps) {
  const { t } = useTranslation()
  const idPrefix = useId()
  const idempotency = useIdempotencyKey()
  const isEdit = editing !== null

  const schema = useMemo(
    () =>
      z
        .object({
          name: z
            .string()
            .trim()
            .min(1, t('system.param.validation.nameRequired'))
            .max(64, t('validation.tooLong')),
          key: z
            .string()
            .trim()
            .min(1, t('system.param.validation.keyRequired'))
            .max(128, t('validation.tooLong'))
            .regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/, t('validation.paramKeyPattern')),
          valueType: z.enum(PARAM_VALUE_TYPES),
          value: z.string(),
          remark: z.string().max(255, t('validation.tooLong')),
        })
        .superRefine((values, ctx) => {
          const raw = values.value
          if ([...raw].length > 2048) {
            ctx.addIssue({
              code: 'custom',
              path: ['value'],
              message: t('validation.param.stringMax'),
            })
            return
          }
          if (values.valueType === 'BOOL') {
            if (raw !== 'true' && raw !== 'false') {
              ctx.addIssue({
                code: 'custom',
                path: ['value'],
                message: t('validation.param.bool'),
              })
            }
            return
          }
          if (values.valueType === 'INT') {
            if (!/^-?\d+$/.test(raw)) {
              ctx.addIssue({
                code: 'custom',
                path: ['value'],
                message: t('validation.param.int'),
              })
              return
            }
            const parsed = BigInt(raw)
            if (parsed < INT64_MIN || parsed > INT64_MAX) {
              ctx.addIssue({
                code: 'custom',
                path: ['value'],
                message: t('validation.param.intRange'),
              })
            }
            return
          }
          if (values.valueType === 'JSON') {
            try {
              JSON.parse(raw)
            } catch {
              ctx.addIssue({
                code: 'custom',
                path: ['value'],
                message: t('validation.param.json'),
              })
            }
          }
        }),
    [t],
  )

  type ParamForm = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    clearErrors,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ParamForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', key: '', valueType: 'STRING', value: '', remark: '' },
    mode: 'onTouched',
  })

  const valueType = watch('valueType')
  const value = watch('value')

  useEffect(() => {
    if (!open) return
    idempotency.reset()
    reset(
      editing
        ? {
            name: editing.name,
            key: editing.key,
            valueType: editing.valueType,
            value: editing.value,
            remark: editing.remark,
          }
        : { name: '', key: '', valueType: 'STRING', value: '', remark: '' },
    )
  }, [open, editing, reset, idempotency])

  function handleValueTypeChange(next: string) {
    const nextType = next as ParamValueType
    setValue('valueType', nextType)
    clearErrors('value')
    if (nextType === 'BOOL' && value !== 'true' && value !== 'false') {
      setValue('value', 'false')
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (editing) {
        await updateParam({
          id: editing.id,
          value: values.value,
          name: values.name.trim(),
          remark: values.remark.trim(),
        })
        toast.success(t('system.param.saveSuccess'))
      } else {
        await createParam(
          {
            key: values.key.trim(),
            value: values.value,
            valueType: values.valueType,
            name: values.name.trim(),
            remark: values.remark.trim(),
          },
          idempotency.get(),
        )
        idempotency.clear()
        toast.success(t('system.param.createSuccess'))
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
      title={t(isEdit ? 'system.param.dialog.editTitle' : 'system.param.dialog.createTitle')}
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
        <FormField
          label={t('system.param.dialog.name')}
          htmlFor={`${idPrefix}-name`}
          required
          error={errors.name?.message}
        >
          <Input
            id={`${idPrefix}-name`}
            maxLength={64}
            invalid={Boolean(errors.name)}
            {...register('name')}
          />
        </FormField>

        <FormField
          label={t('system.param.dialog.key')}
          htmlFor={`${idPrefix}-key`}
          required
          error={errors.key?.message}
        >
          <Input
            id={`${idPrefix}-key`}
            disabled={isEdit}
            inputClassName="font-mono"
            placeholder={t('system.param.dialog.keyPlaceholder')}
            maxLength={128}
            invalid={Boolean(errors.key)}
            {...register('key')}
          />
        </FormField>

        <FormField label={t('system.param.dialog.valueType')} required>
          <RadioGroup value={valueType} onValueChange={handleValueTypeChange} disabled={isEdit}>
            {PARAM_VALUE_TYPES.map((type) => (
              <RadioOption
                key={type}
                value={type}
                disabled={isEdit}
                label={t(PARAM_VALUE_TYPE_KEYS[type])}
              />
            ))}
          </RadioGroup>
        </FormField>

        <FormField
          label={t('system.param.dialog.value')}
          htmlFor={`${idPrefix}-value`}
          error={errors.value?.message}
        >
          {valueType === 'BOOL' ? (
            <div className="flex items-center gap-2.5">
              <Switch
                id={`${idPrefix}-value`}
                checked={value === 'true'}
                onCheckedChange={(checked) =>
                  setValue('value', checked ? 'true' : 'false', { shouldValidate: true })
                }
              />
              <span className="text-sm text-fg-muted">{value === 'true' ? 'true' : 'false'}</span>
            </div>
          ) : valueType === 'JSON' ? (
            <Textarea
              id={`${idPrefix}-value`}
              rows={4}
              className="font-mono text-xs"
              placeholder={t('system.param.dialog.jsonPlaceholder')}
              invalid={Boolean(errors.value)}
              {...register('value')}
            />
          ) : (
            <Input
              id={`${idPrefix}-value`}
              inputMode={valueType === 'INT' ? 'numeric' : undefined}
              inputClassName={valueType === 'INT' ? 'font-mono' : undefined}
              maxLength={valueType === 'STRING' ? 2048 : undefined}
              placeholder={
                valueType === 'INT'
                  ? t('system.param.dialog.intPlaceholder')
                  : t('system.param.dialog.valuePlaceholder')
              }
              invalid={Boolean(errors.value)}
              {...register('value')}
            />
          )}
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
