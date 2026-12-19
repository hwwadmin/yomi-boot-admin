import type { ParamValueType } from '@/api/types'

export const PARAM_VALUE_TYPES: readonly ParamValueType[] = ['STRING', 'BOOL', 'INT', 'JSON']

export const PARAM_VALUE_TYPE_KEYS: Record<ParamValueType, string> = {
  STRING: 'system.param.valueType.string',
  BOOL: 'system.param.valueType.bool',
  INT: 'system.param.valueType.int',
  JSON: 'system.param.valueType.json',
}
