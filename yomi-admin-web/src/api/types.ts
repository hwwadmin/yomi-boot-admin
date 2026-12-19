import type { components, operations } from './schema'

export type Schemas = components['schemas']

export type EnvelopeBase = Schemas['EnvelopeBase']
export type CaptchaChallenge = Schemas['CaptchaOutput']
export type LoginConfig = Schemas['LoginConfig']
export type LoginParams = Schemas['LoginRequest']
export type LoginResult = Schemas['LoginOutput']
export type IdentityView = Schemas['IdentityView']
export type MenuView = Schemas['MenuView']
export type IdentityRole = Schemas['RoleView']
export type UpdateProfilePayload = Schemas['UpdateProfileRequest']
export type ChangePasswordPayload = Schemas['ChangePasswordRequest']
export type ResetPasswordPayload = Schemas['ResetPasswordRequest']

export type Status = Schemas['Status']
export type PermissionType = Schemas['PermissionType']
export type ParamValueType = Schemas['ParamValueType']

export type UserItem = Schemas['UserItem']
export type UserSessionItem = Schemas['UserSessionItem']
export type UserRoleBinding = Schemas['UserRolesOutput']
export type CreateUserPayload = Schemas['CreateUserRequest']
export type UpdateUserPayload = Schemas['UpdateUserRequest']

export type RoleItem = Schemas['RoleItem']
export type RoleBrief = Schemas['RoleBrief']
export type RoleDetail = Schemas['RoleDetail']
export type CreateRolePayload = Schemas['CreateRoleRequest']
export type UpdateRolePayload = Schemas['UpdateRoleRequest']

export type PermissionItem = Schemas['PermissionItem']
export type CreatePermissionPayload = Schemas['CreatePermissionRequest']
export type UpdatePermissionPayload = Schemas['UpdatePermissionRequest']

export type PermissionGroupItem = Schemas['PermissionGroupItem']
export type PermissionGroupDetail = Schemas['PermissionGroupDetail']
export type CreatePermissionGroupPayload = Schemas['CreatePermissionGroupRequest']
export type UpdatePermissionGroupPayload = Schemas['UpdatePermissionGroupRequest']

export type ParamItem = Schemas['ParamItem']
export type CreateParamPayload = Schemas['CreateParamRequest']
export type UpdateParamPayload = Schemas['UpdateParamRequest']

export type AuditLogItem = Schemas['AuditLogItem']
export type AuditLogPhase = NonNullable<AuditLogItem['phase']>
export type AuditLogResult = NonNullable<AuditLogItem['result']>

export type HttpRecordItem = Schemas['RecordItem']
export type HttpRecordDetail = Schemas['RecordDetail']

export type RbacCacheRefreshResult = Schemas['CacheRefreshOutput']

export interface PageQuery {
  page: number
  pageSize: number
}

type OperationQuery<T extends keyof operations> = NonNullable<
  operations[T]['parameters'] extends { query?: infer Q } ? Q : never
>

type ListQuery<T extends keyof operations> = PageQuery &
  Omit<OperationQuery<T>, 'page' | 'pageSize'>

export type UserQuery = ListQuery<'pageUsers'>
export type RoleQuery = ListQuery<'pageRoles'>
export type PermissionQuery = ListQuery<'pagePermissions'>
export type PermissionGroupQuery = ListQuery<'pagePermissionGroups'>
export type ParamQuery = ListQuery<'pageParams'>
export type AuditLogQuery = ListQuery<'pageAuditLogs'>
export type HttpRecordQuery = ListQuery<'pageHttpRecords'>
