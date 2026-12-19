import type { ReactNode } from 'react'

import { Toast } from '@base-ui/react/toast'
import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'

import { ConfirmProvider } from '@/components/admin/confirm-provider'
import { Toaster } from '@/components/ui/toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import { toastManager } from '@/lib/toast'

import { createQueryClient } from './query-client'

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      <Toast.Provider toastManager={toastManager} timeout={3000} limit={4}>
        <TooltipProvider>
          <ConfirmProvider>
            {children}
            <Toaster />
          </ConfirmProvider>
        </TooltipProvider>
      </Toast.Provider>
    </QueryClientProvider>
  )
}
