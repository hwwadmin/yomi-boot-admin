import type { ReactNode } from 'react'

import { Toast } from '@base-ui/react/toast'
import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { ConfirmProvider } from '@/components/admin/confirm-provider'
import { PermissionsProvider } from '@/features/auth'
import { Toaster } from '@/components/ui/toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import i18n from '@/i18n'
import { toast, toastManager } from '@/lib/toast'
import { useAuthStore } from '@/stores/auth'

import { createQueryClient } from './query-client'

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient)

  useEffect(() => {
    return useAuthStore.subscribe((state, prev) => {
      if (prev.token && !state.token) queryClient.clear()
      if (state.sessionExpired && !prev.sessionExpired) {
        toast.error(i18n.t('errors.sessionExpired'))
      }
    })
  }, [queryClient])

  return (
    <QueryClientProvider client={queryClient}>
      <PermissionsProvider>
        <Toast.Provider toastManager={toastManager} timeout={3000} limit={4}>
          <TooltipProvider>
            <ConfirmProvider>
              {children}
              <Toaster />
            </ConfirmProvider>
          </TooltipProvider>
        </Toast.Provider>
      </PermissionsProvider>
    </QueryClientProvider>
  )
}
