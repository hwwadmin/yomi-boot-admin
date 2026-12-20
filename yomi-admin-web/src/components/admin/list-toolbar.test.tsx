import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ListToolbar } from '@/components/admin/list-toolbar'
import { TooltipProvider } from '@/components/ui/tooltip'

describe('ListToolbar', () => {
  it('renders the search button before reset and forwards click handlers', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    const onReset = vi.fn()

    render(
      <TooltipProvider>
        <ListToolbar onSearch={onSearch} onReset={onReset}>
          <input aria-label="关键词" />
        </ListToolbar>
      </TooltipProvider>,
    )

    const searchButton = screen.getByRole('button', { name: '查询' })
    const resetButton = screen.getByRole('button', { name: '重置' })
    expect(
      searchButton.compareDocumentPosition(resetButton) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()

    await user.click(searchButton)
    expect(onSearch).toHaveBeenCalledOnce()

    await user.click(resetButton)
    expect(onReset).toHaveBeenCalledOnce()
  })
})
