import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { FormDialog } from '@/components/admin/form-dialog'
import { FormField } from '@/components/admin/form-field'
import { Input, Textarea } from '@/components/ui/input'
import { RadioGroup, RadioOption } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { createParam, updateParam } from '@/features/system-param/api'
import { createParamSchema, type ParamForm } from '@/features/system-param/schema'
import { PARAM_VALUE_TYPES, PARAM_VALUE_TYPE_KEYS } from '@/features/system-param/constants'
import { useFieldId } from '@/hooks/useFieldId'
import { useFormDialog } from '@/hooks/useFormDialog'
import { queryKeys } from '@/lib/queryKeys'
import type { ParamItem, ParamValueType } from '@/api/types'

export interface ParamFormDialogProps {
  editing: ParamItem | null
  onClose: () => void
}

export function ParamFormDialog({ editing, onClose }: ParamFormDialogProps) {
  const { t } = useTranslation()
  const fieldId = useFieldId()
  const isEdit = editing !== null

  const schema = useMemo(() => createParamSchema(t), [t])

  const { form, pending, onSubmit } = useFormDialog<ParamForm>({
    schema,
    defaultValues: editing
      ? {
          name: editing.name,
          key: editing.key,
          valueType: editing.valueType,
          value: editing.value,
          remark: editing.remark,
        }
      : { name: '', key: '', valueType: 'STRING', value: '', remark: '' },
    mutationFn: (values, idempotencyKey) => {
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
        idempotencyKey,
      )
    },
    successMessage: t(isEdit ? 'system.param.saveSuccess' : 'system.param.createSuccess'),
    invalidateKeys: [queryKeys.params.root],
    onClose,
  })

  const {
    register,
    setValue,
    clearErrors,
    watch,
    formState: { errors },
  } = form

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

  return (
    <FormDialog
      onClose={onClose}
      title={t(isEdit ? 'system.param.dialog.editTitle' : 'system.param.dialog.createTitle')}
      size="xl"
      submitting={pending}
      onSubmit={onSubmit}
    >
      <FormField
        label={t('system.param.dialog.name')}
        htmlFor={fieldId('name')}
        required
        error={errors.name?.message}
      >
        <Input
          id={fieldId('name')}
          maxLength={64}
          invalid={Boolean(errors.name)}
          {...register('name')}
        />
      </FormField>

      <FormField
        label={t('system.param.dialog.key')}
        htmlFor={fieldId('key')}
        required
        error={errors.key?.message}
      >
        <Input
          id={fieldId('key')}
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
        htmlFor={fieldId('value')}
        error={errors.value?.message}
      >
        {valueType === 'BOOL' ? (
          <div className="flex items-center gap-2.5">
            <Switch
              id={fieldId('value')}
              checked={value === 'true'}
              onCheckedChange={(checked) =>
                setValue('value', checked ? 'true' : 'false', { shouldValidate: true })
              }
            />
            <span className="text-sm text-fg-muted">{value === 'true' ? 'true' : 'false'}</span>
          </div>
        ) : valueType === 'JSON' ? (
          <Textarea
            id={fieldId('value')}
            rows={4}
            className="font-mono text-xs"
            placeholder={t('system.param.dialog.jsonPlaceholder')}
            invalid={Boolean(errors.value)}
            {...register('value')}
          />
        ) : (
          <Input
            id={fieldId('value')}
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
