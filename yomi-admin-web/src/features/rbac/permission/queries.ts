import { queryOptions } from '@tanstack/react-query'

import { listAllPermissions } from '@/features/rbac/permission/api'
import { queryKeys } from '@/lib/queryKeys'

export const permissionsAllQueryOptions = queryOptions({
  queryKey: queryKeys.permissions.all,
  queryFn: ({ signal }) => listAllPermissions(signal),
  staleTime: 0,
})
