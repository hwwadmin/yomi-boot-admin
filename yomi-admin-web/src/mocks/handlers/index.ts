import { auditLogHandlers } from './auditLog'
import { authHandlers } from './auth'
import { httpRecordHandlers } from './httpRecord'
import { paramHandlers } from './param'
import { permissionHandlers } from './permission'
import { permissionGroupHandlers } from './permissionGroup'
import { roleHandlers } from './role'
import { userHandlers } from './user'

export const handlers = [
  ...authHandlers,
  ...userHandlers,
  ...roleHandlers,
  ...permissionGroupHandlers,
  ...permissionHandlers,
  ...httpRecordHandlers,
  ...paramHandlers,
  ...auditLogHandlers,
]
