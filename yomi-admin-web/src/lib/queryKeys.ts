export const queryKeys = {
  auth: {
    config: ['auth', 'config'] as const,
    captcha: ['auth', 'captcha'] as const,
    profileRoot: ['auth', 'profile'] as const,
    profile: (token: string) => ['auth', 'profile', token] as const,
  },
  users: {
    root: ['users'] as const,
    list: (params: unknown) => ['users', params] as const,
    sessions: (userId: string) => ['user-sessions', userId] as const,
    roles: (userId: string) => ['user-roles', userId] as const,
  },
  roles: {
    root: ['roles'] as const,
    list: (params: unknown) => ['roles', params] as const,
    options: ['roles', 'user-filter'] as const,
    assignments: ['role-assignment'] as const,
    assignment: (roleId: string) => ['role-assignment', roleId] as const,
  },
  permissions: {
    root: ['permissions'] as const,
    list: (params: unknown) => ['permissions', params] as const,
    all: ['permissions-all'] as const,
  },
  permissionGroups: {
    root: ['permission-groups'] as const,
    list: (params: unknown) => ['permission-groups', params] as const,
    all: ['permission-groups-all'] as const,
    detail: (groupId: string) => ['permission-group-detail', groupId] as const,
  },
  params: {
    root: ['params'] as const,
    list: (params: unknown) => ['params', params] as const,
  },
  auditLogs: {
    list: (params: unknown) => ['audit-logs', params] as const,
  },
  httpRecords: {
    list: (params: unknown) => ['http-records', params] as const,
    detail: (id: string | null) => ['http-record-detail', id] as const,
  },
}
