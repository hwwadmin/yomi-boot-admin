import type { ReactNode } from 'react'

import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'

import { cn } from '@/lib/utils'

export const Tabs = TabsPrimitive.Root

export function TabsList({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <TabsPrimitive.List className={cn('flex items-center gap-1 border-b border-border', className)}>
      {children}
    </TabsPrimitive.List>
  )
}

export function TabsTrigger({
  value,
  children,
  className,
}: {
  value: string
  children: ReactNode
  className?: string
}) {
  return (
    <TabsPrimitive.Tab
      value={value}
      className={cn(
        '-mb-px inline-flex h-9 items-center border-b-2 border-transparent px-3 text-sm font-medium text-fg-muted transition-colors hover:text-fg data-active:border-primary data-active:text-fg',
        className,
      )}
    >
      {children}
    </TabsPrimitive.Tab>
  )
}

export function TabsContent({
  value,
  children,
  className,
}: {
  value: string
  children: ReactNode
  className?: string
}) {
  return (
    <TabsPrimitive.Panel value={value} className={cn('pt-3 outline-none', className)}>
      {children}
    </TabsPrimitive.Panel>
  )
}
