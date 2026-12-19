import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { ConfirmProvider, useConfirm } from '@/components/admin/confirm-provider'

function Harness({ onResult }: { onResult: (label: string, value: boolean) => void }) {
  const confirm = useConfirm()
  return (
    <button
      type="button"
      onClick={() => {
        void confirm({ title: 'First', message: 'first message' }).then((value) =>
          onResult('first', value),
        )
        void confirm({ title: 'Second', message: 'second message' }).then((value) =>
          onResult('second', value),
        )
      }}
    >
      trigger
    </button>
  )
}

describe('ConfirmProvider', () => {
  it('resolves the previous confirm as false when a new confirm replaces it', async () => {
    const user = userEvent.setup()
    const results: Array<[string, boolean]> = []
    render(
      <ConfirmProvider>
        <Harness onResult={(label, value) => results.push([label, value])} />
      </ConfirmProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'trigger' }))
    expect(screen.getByText('Second')).toBeInTheDocument()
    await waitFor(() => expect(results).toContainEqual(['first', false]))

    await user.click(screen.getByRole('button', { name: '确定' }))
    await waitFor(() => expect(results).toContainEqual(['second', true]))
  })
})
