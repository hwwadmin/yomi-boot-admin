import { Button } from '@/components/ui/button'

export interface ErrorPageProps {
  code: string
  message: string
  actionLabel: string
  onAction: () => void
}

export function ErrorPage({ code, message, actionLabel, onAction }: ErrorPageProps) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 bg-bg px-4 text-center">
      <div className="text-7xl font-semibold tracking-tight text-fg-subtle">{code}</div>
      <p className="text-sm text-fg-muted">{message}</p>
      <Button variant="primary" className="mt-2" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  )
}
