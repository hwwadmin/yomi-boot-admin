import type { ComponentProps, ReactNode } from 'react'

import { Menu } from '@base-ui/react/menu'

import { cn } from '@/lib/utils'

import { menuItemClass, popupPanelClass } from './styles'

export const DropdownMenu = Menu.Root

export function DropdownMenuTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof Menu.Trigger>) {
  return (
    <Menu.Trigger className={cn('inline-flex items-center', className)} {...props}>
      {children}
    </Menu.Trigger>
  )
}

export interface DropdownMenuContentProps {
  children: ReactNode
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'bottom' | 'left' | 'right'
  sideOffset?: number
  className?: string
}

export function DropdownMenuContent({
  children,
  align = 'end',
  side = 'bottom',
  sideOffset = 6,
  className,
}: DropdownMenuContentProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner
        align={align}
        side={side}
        sideOffset={sideOffset}
        className="z-50 outline-none"
      >
        <Menu.Popup className={cn(popupPanelClass, 'min-w-40 p-1', className)}>
          {children}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  )
}

export interface DropdownMenuItemProps {
  children: ReactNode
  icon?: ReactNode
  destructive?: boolean
  disabled?: boolean
  onClick?: () => void
  className?: string
}

export function DropdownMenuItem({
  children,
  icon,
  destructive = false,
  disabled = false,
  onClick,
  className,
}: DropdownMenuItemProps) {
  return (
    <Menu.Item
      disabled={disabled}
      onClick={onClick}
      className={cn(
        menuItemClass,
        destructive && 'text-danger data-highlighted:bg-danger-soft',
        className,
      )}
    >
      {icon}
      {children}
    </Menu.Item>
  )
}

export function DropdownMenuSeparator() {
  return <Menu.Separator className="my-1 h-px bg-border" />
}
