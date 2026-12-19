import { queryOptions, useQuery } from '@tanstack/react-query'

import { getProfile } from '@/features/auth/api'
import { queryKeys } from '@/lib/queryKeys'
import { useAuthStore } from '@/stores/auth'

export const profileQueryKey = queryKeys.auth.profile

export const profileQueryOptions = (token: string) =>
  queryOptions({
    queryKey: profileQueryKey(token),
    queryFn: ({ signal }) => getProfile(signal),
    staleTime: Infinity,
    retry: false,
  })

/** 当前登录用户资料；token 为空时自动禁用 */
export function useProfile() {
  const token = useAuthStore((state) => state.token)
  return useQuery({
    ...profileQueryOptions(token),
    enabled: Boolean(token),
  })
}
