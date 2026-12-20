import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { useFormDialog } from '@/hooks/useFormDialog'

vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

const schema = z.object({ name: z.string().trim().min(1, 'required') })
type Values = z.infer<typeof schema>

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('useFormDialog', () => {
  it('blocks invalid submit and closes after a valid submit', async () => {
    const mutationFn = vi.fn().mockResolvedValue(null)
    const onClose = vi.fn()
    const { result } = renderHook(
      () =>
        useFormDialog<Values>({
          schema,
          defaultValues: { name: '' },
          mutationFn,
          successMessage: 'ok',
          onClose,
        }),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.onSubmit()
    })
    expect(mutationFn).not.toHaveBeenCalled()

    await act(async () => {
      result.current.form.setValue('name', 'alice')
    })
    await act(async () => {
      await result.current.onSubmit()
    })

    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(mutationFn).toHaveBeenCalledTimes(1)
    expect(typeof mutationFn.mock.calls[0]?.[1]).toBe('string')
    expect(result.current.pending).toBe(false)
  })

  it('stops submit when beforeSubmit rejects', async () => {
    const mutationFn = vi.fn()
    const onClose = vi.fn()
    const beforeSubmit = vi.fn().mockResolvedValue(false)
    const { result } = renderHook(
      () =>
        useFormDialog<Values>({
          schema,
          defaultValues: { name: 'alice' },
          mutationFn,
          successMessage: 'ok',
          onClose,
          beforeSubmit,
        }),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.onSubmit()
    })
    await waitFor(() => expect(beforeSubmit).toHaveBeenCalled())
    expect(mutationFn).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    expect(result.current.pending).toBe(false)
  })
})
