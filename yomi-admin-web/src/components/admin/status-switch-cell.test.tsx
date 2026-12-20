import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { StatusSwitchCell } from '@/components/admin/status-switch-cell'

describe('StatusSwitchCell', () => {
  it('renders a read-only status dot when not editable', () => {
    render(<StatusSwitchCell status="DISABLED" editable={false} onChange={vi.fn()} />)

    expect(screen.getByText('禁用')).toBeInTheDocument()
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  })

  it('emits the next status when toggled', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<StatusSwitchCell status="ENABLED" editable onChange={onChange} />)

    await user.click(screen.getByRole('switch'))
    expect(onChange).toHaveBeenCalledWith('DISABLED')
  })
})
