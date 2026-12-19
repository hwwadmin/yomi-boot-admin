import { zodResolver } from '@hookform/resolvers/zod'
import { useId, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input, Textarea } from '@/components/ui/input'
import { RadioGroup, RadioOption } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { createParam, updateParam } from '@/features/system-param/api'
import { createParamSchema, type ParamForm } from '@/features/system-param/schema'
import { PARAM_VALUE_TYPES, PARAM_VALUE_TYPE_KEYS } from '@/features/system-param/constants'
import { useApiMutation } from '@/hooks/useApiMutation'
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey'
import { queryKeys } from '@/lib/queryKeys'
import type { ParamItem, ParamValueType } from '@/api/types'

export interface ParamFormDialogProps {
  editing: ParamItem | null
  onClose: () => void
}

export function ParamFormDialog({ editing, onClose }: ParamFormDialogProps) {
  const { t } = useTranslation()
  const idPrefix = useId()
  const idempotency = useIdempotencyKey()
  const [submitting, setSubmitting] = useState(false)
  const isEdit = editing !== null

  const schema = useMemo(() => createParamSchema(t), [t])

  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    watch,
    formState: { errors },
  } = useForm<ParamForm>({
    resolver: zodResolver(schema),
    defaultValues: editing
      ? {
          name: editing.name,
          key: editing.key,
          valueType: editing.valueType,
          value: editing.value,
          remark: editing.remark,
        }
      : { name: '', key: '', valueType: 'STRING', value: '', remark: '' },
    mode: 'onTouched',
  })

  const valueType = watch('valueType')
  const value = watch('value')

  function handleValueTypeChange(next: string) {
    const nextType = next as ParamValueType
    setValue('valueType', nextType)
    clearErrors('value')
    if (nextType === 'BOOL' && value !== 'true' && value !== 'false') {
      setValue('value', 'false')
    }
  }

  const saveMutation = useApiMutation({
    mutationFn: (values: ParamForm) => {
      if (editing) {
        return updateParam({
          id: editing.id,
          value: values.value,
          name: values.name.trim(),
          remark: values.remark.trim(),
        })
      }
      return createParam(
        {
          key: values.key.trim(),
          value: values.value,
          valueType: values.valueType,
          name: values.name.trim(),
          remark: values.remark.trim(),
        },
        idempotency.get(),
      )
    },
    successMessage: t(isEdit ? 'system.param.saveSuccess' : 'system.param.createSuccess'),
    invalidateKeys: [queryKeys.params.root],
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
      title={t(isEdit ? 'system.param.dialog.editTitle' : 'system.param.dialog.createTitle')}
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
