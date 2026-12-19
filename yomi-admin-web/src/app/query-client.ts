import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'

import { reportApiError } from '@/app/error-reporter'

export function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => reportApiError(error),
    }),
    mutationCache: new MutationCache({
      onError: (error) => reportApiError(error),
    }),
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 10_000,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: false,
      },
    },
  })
}
