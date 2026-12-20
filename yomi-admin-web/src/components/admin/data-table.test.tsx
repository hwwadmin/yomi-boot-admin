import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ColumnDef } from '@tanstack/react-table'
import { describe, expect, it, vi } from 'vitest'

import { DataTable } from '@/components/admin/data-table'

interface DemoRow {
  id: string
  name: string
}

const columns: ColumnDef<DemoRow>[] = [
  {
    id: 'name',
    header: 'Name',
    cell: ({ row }) => <span>{row.original.name}</span>,
  },
]

const rows: DemoRow[] = [
  { id: '1', name: 'Alpha' },
  { id: '2', name: 'Beta' },
]

describe('DataTable', () => {
  it('renders rows and handles pagination callbacks', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    const onPageSizeChange = vi.fn()

    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        pagination={{
          total: 42,
          page: 1,
          pageSize: 10,
          onPageChange,
          onPageSizeChange,
        }}
      />,
    )

    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Beta')).toBeInTheDocument()
    expect(screen.getByText('第 1-10 条，共 42 条')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '第 2 页' }))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('shows empty state when there is no data', () => {
    render(<DataTable columns={columns} data={[]} emptyTitle="Nothing here" />)
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows skeleton rows while loading', () => {
    render(<DataTable columns={columns} data={[]} loading />)
    expect(screen.queryByText('共有 0 条')).not.toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.queryByText('Nothing here')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('加载中')
  })

  it('shows a loading overlay while refreshing existing rows', () => {
    render(<DataTable columns={columns} data={rows} loading />)
    expect(screen.getByRole('status')).toHaveTextContent('加载中')
    expect(screen.getByText('Alpha')).toBeInTheDocument()
  })

  it('shows a loading overlay when a refresh starts from the idle state', () => {
    const { rerender } = render(<DataTable columns={columns} data={rows} />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    rerender(<DataTable columns={columns} data={rows} loading />)
    expect(screen.getByRole('status')).toHaveTextContent('加载中')
  })
})
