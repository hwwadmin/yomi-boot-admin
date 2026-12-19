import type { ReactElement, ReactNode } from 'react'

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip'

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <TooltipPrimitive.Provider delay={300}>{children}</TooltipPrimitive.Provider>
}

export interface TooltipProps {
  content: ReactNode
  children: ReactElement
  side?: 'top' | 'bottom' | 'left' | 'right'
  sideOffset?: number
}

export function Tooltip({ content, children, side = 'top', sideOffset = 6 }: TooltipProps) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger render={children} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner
          side={side}
          sideOffset={sideOffset}
          className="z-50 outline-none"
        >
          <TooltipPrimitive.Popup className="rounded-md bg-fg px-2 py-1 text-xs font-medium text-bg shadow-popover transition duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0">
            {content}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
