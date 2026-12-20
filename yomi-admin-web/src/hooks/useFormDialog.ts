import { zodResolver } from '@hookform/resolvers/zod'
import type { QueryKey } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, type DefaultValues, type FieldValues, type UseFormReturn } from 'react-hook-form'
import type { z } from 'zod'

import { useApiMutation } from '@/hooks/useApiMutation'
import { useIdempotencyKey } from '@/hooks/useIdempotencyKey'

export interface UseFormDialogOptions<TValues extends FieldValues, TData = unknown> {
  schema: z.ZodType<TValues, TValues>
  defaultValues: DefaultValues<TValues>
  mutationFn: (values: TValues, idempotencyKey: string) => Promise<TData>
  successMessage: string
  invalidateKeys?: readonly QueryKey[]
  onSuccess?: (data: TData, values: TValues) => void | Promise<void>
  onClose: () => void
  beforeSubmit?: (values: TValues) => boolean | Promise<boolean>
}

export interface UseFormDialogResult<TValues extends FieldValues> {
  form: UseFormReturn<TValues>
  pending: boolean
  onSubmit: () => Promise<void>
}

/** 表单弹窗提交编排：校验、防重、幂等键、成功提示、缓存失效与关闭 */
export function useFormDialog<TValues extends FieldValues, TData = unknown>({
  schema,
  defaultValues,
  mutationFn,
  successMessage,
  invalidateKeys,
  onSuccess,
  onClose,
  beforeSubmit,
}: UseFormDialogOptions<TValues, TData>): UseFormDialogResult<TValues> {
  const idempotency = useIdempotencyKey()
  const [submitting, setSubmitting] = useState(false)
  const form = useForm<TValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onTouched',
  })

  const mutation = useApiMutation({
    mutationFn: (values: TValues) => mutationFn(values, idempotency.get()),
    successMessage,
    invalidateKeys,
    onSuccess: async (data, values) => {
      idempotency.clear()
      onClose()
      await onSuccess?.(data, values)
    },
  })
  const { mutate } = mutation

  const onSubmit = form.handleSubmit(async (values) => {
    if (submitting || mutation.isPending) return
    setSubmitting(true)
    if (beforeSubmit) {
      const confirmed = await beforeSubmit(values)
      if (!confirmed) {
        setSubmitting(false)
        return
      }
    }
    mutate(values, {
      onSettled: () => {
        setSubmitting(false)
      },
    })
  })

  return {
    form,
    pending: mutation.isPending || submitting,
    onSubmit,
  }
}
