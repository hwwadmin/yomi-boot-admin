import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useDeleteAction, useStatusAction } from '@/hooks/useResourceActions'

const confirmMock = vi.fn()

vi.mock('@/components/admin/confirm-provider', () => ({
  useConfirm: () => confirmMock,
}))

vi.mock('@/lib/toast', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() },
}))

interface Row {
  id: string
  name: string
}

const row: Row = { id: '1', name: 'Ops' }

const COPY = {
  enableTitleKey: 'enableTitle',
  disableTitleKey: 'disableTitle',
  enableMessageKey: 'enableMessage',
  disableMessageKey: 'disableMessage',
  vars: (item: Row) => ({ name: item.name }),
}

const DELETE_COPY = {
  titleKey: 'deleteTitle',
  messageKey: 'deleteMessage',
  tone: 'danger' as const,
  vars: (item: Row) => ({ name: item.name }),
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
  return { queryClient, Wrapper }
}

beforeEach(() => {
  confirmMock.mockReset()
})

describe('useStatusAction', () => {
  it('runs mutation after confirmation and invalidates keys', async () => {
    confirmMock.mockResolvedValue(true)
    const mutationFn = vi.fn().mockResolvedValue(null)
    const { queryClient, Wrapper } = createWrapper()
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(
      () =>
        useStatusAction<Row>({
          mutationFn,
          successMessage: 'updated',
          invalidateKeys: [['rows']],
          copy: COPY,
        }),
      { wrapper: Wrapper },
    )

    await act(async () => {
      await result.current.handleStatusChange(row, 'DISABLED')
    })

    expect(confirmMock).toHaveBeenCalledTimes(1)
    expect(mutationFn).toHaveBeenCalledWith(row, 'DISABLED')
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['rows'] })
    expect(result.current.pendingStatusId).toBeNull()
  })

  it('does not mutate when confirmation is cancelled', async () => {
    confirmMock.mockResolvedValue(false)
    const mutationFn = vi.fn().mockResolvedValue(null)
    const { Wrapper } = createWrapper()
    const { result } = renderHook(
      () =>
        useStatusAction<Row>({
          mutationFn,
          successMessage: 'updated',
          invalidateKeys: [['rows']],
          copy: COPY,
        }),
      { wrapper: Wrapper },
    )

    await act(async () => {
      await result.current.handleStatusChange(row, 'ENABLED')
    })

    expect(mutationFn).not.toHaveBeenCalled()
  })
})

describe('useDeleteAction', () => {
  it('deletes the row and moves to previous page when last item removed', async () => {
    confirmMock.mockResolvedValue(true)
    const mutationFn = vi.fn().mockResolvedValue(null)
    const onPageChange = vi.fn()
    const { Wrapper } = createWrapper()
    const { result } = renderHook(
      () =>
        useDeleteAction<Row>({
          mutationFn,
          successMessage: 'deleted',
          invalidateKeys: [['rows']],
          items: [row],
          page: 2,
          onPageChange,
          copy: DELETE_COPY,
        }),
      { wrapper: Wrapper },
    )

    await act(async () => {
      await result.current.handleDelete(row)
    })

    expect(mutationFn).toHaveBeenCalledWith('1')
    expect(onPageChange).toHaveBeenCalledWith(1)
    expect(result.current.deletingId).toBeNull()
  })

  it('does not change page when other items remain', async () => {
    confirmMock.mockResolvedValue(true)
    const mutationFn = vi.fn().mockResolvedValue(null)
    const onPageChange = vi.fn()
    const { Wrapper } = createWrapper()
    const { result } = renderHook(
      () =>
        useDeleteAction<Row>({
          mutationFn,
          successMessage: 'deleted',
          invalidateKeys: [['rows']],
          items: [row, { id: '2', name: 'Other' }],
          page: 2,
          onPageChange,
          copy: DELETE_COPY,
        }),
      { wrapper: Wrapper },
    )

    await act(async () => {
      await result.current.handleDelete(row)
    })

    expect(mutationFn).toHaveBeenCalledWith('1')
    expect(onPageChange).not.toHaveBeenCalled()
  })
})
