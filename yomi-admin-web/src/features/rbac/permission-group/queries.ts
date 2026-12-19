import { queryOptions } from '@tanstack/react-query'

import {
  getPermissionGroupDetail,
  listAllPermissionGroups,
} from '@/features/rbac/permission-group/api'
import { queryKeys } from '@/lib/queryKeys'

export const permissionGroupsAllQueryOptions = queryOptions({
  queryKey: queryKeys.permissionGroups.all,
  queryFn: ({ signal }) => listAllPermissionGroups(signal),
  staleTime: 0,
})

export const permissionGroupDetailQueryOptions = (groupId: string) =>
  queryOptions({
    queryKey: queryKeys.permissionGroups.detail(groupId),
    queryFn: ({ signal }) => getPermissionGroupDetail(groupId, signal),
    staleTime: 0,
  })
