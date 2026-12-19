import { cn } from '@/lib/utils'

export interface AvatarProps {
  name?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeClass = {
  sm: 'size-7 text-xs',
  md: 'size-8 text-xs',
  lg: 'size-12 text-base',
}

export function Avatar({ name, size = 'md', className }: AvatarProps) {
  const initial = name?.trim().charAt(0).toUpperCase() || 'U'
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary-text select-none',
        sizeClass[size],
        className,
      )}
      aria-hidden="true"
    >
      {initial}
    </span>
  )
}
