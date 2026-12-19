import type { components } from './schema'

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

export interface UserQuery extends PageQuery {
  keyword?: string
}

export interface RoleQuery extends PageQuery {
  keyword?: string
  status?: Status | ''
}

export interface PermissionQuery extends PageQuery {
  keyword?: string
  type?: PermissionType | ''
  status?: Status | ''
}

export interface PermissionGroupQuery extends PageQuery {
  keyword?: string
  status?: Status | ''
}

export interface ParamQuery extends PageQuery {
  keyword?: string
  valueType?: ParamValueType | ''
  status?: Status | ''
}

export interface AuditLogQuery extends PageQuery {
  keyword?: string
  eventCode?: string
  phase?: AuditLogPhase | ''
  result?: AuditLogResult | ''
  auditId?: string
  startTime?: number
  endTime?: number
}

export interface HttpRecordQuery extends PageQuery {
  keyword?: string
  method?: string
  statusClass?: string
  startTime?: number
  endTime?: number
}
