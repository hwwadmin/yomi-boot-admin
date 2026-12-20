import { useCallback, useId } from 'react'

/** 弹窗内表单字段 id 生成器，保证 label 与控件关联唯一 */
export function useFieldId() {
  const prefix = useId()
  return useCallback((name: string) => `${prefix}-${name}`, [prefix])
}
