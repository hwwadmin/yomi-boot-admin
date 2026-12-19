import type { ReactNode } from 'react'

export interface ListToolbarProps {
  children: ReactNode
  actions?: ReactNode
}

export function ListToolbar({ children, actions }: ListToolbarProps) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface px-5 py-4 shadow-card">
      {children}
      {actions && <div className="ml-auto flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
