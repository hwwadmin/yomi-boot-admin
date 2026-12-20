import { Plus } from 'lucide-react'

import { Can } from '@/components/admin/can'
import { Button } from '@/components/ui/button'

export interface CreateButtonProps {
  label: string
  onClick: () => void
  permission?: string
}

export function CreateButton({ label, onClick, permission }: CreateButtonProps) {
  return (
    <Can permission={permission}>
      <Button variant="primary" onClick={onClick}>
        <Plus className="size-4" aria-hidden="true" />
        {label}
      </Button>
    </Can>
  )
}
