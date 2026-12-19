import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'

import { toast } from '@/lib/toast'

export interface ApiMutationOptions<TData, TVariables> {
  mutationFn: (variables: TVariables) => Promise<TData>
  successMessage?: string
  invalidateKeys?: readonly QueryKey[]
  onSuccess?: (data: TData, variables: TVariables) => void | Promise<void>
}

/** 写操作统一封装：成功提示、回调与缓存失效；错误由 Query/MutationCache 统一提示 */
export function useApiMutation<TData, TVariables>(options: ApiMutationOptions<TData, TVariables>) {
  const queryClient = useQueryClient()

  return useMutation<TData, Error, TVariables>({
    mutationFn: options.mutationFn,
    onSuccess: async (data, variables) => {
      if (options.successMessage) toast.success(options.successMessage)
      await options.onSuccess?.(data, variables)
      if (options.invalidateKeys?.length) {
        for (const key of options.invalidateKeys) {
          void queryClient.invalidateQueries({ queryKey: key })
        }
      }
    },
  })
}
