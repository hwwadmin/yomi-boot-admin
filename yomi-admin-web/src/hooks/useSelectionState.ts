import { useCallback, useState } from 'react'

interface SelectionState {
  key: string
  ids: string[]
}

/** 弹窗多选列表的本地选择态：操作前跟随远端初始值，切换目标实体后自动失效 */
export function useSelectionState(key: string, initialIds: string[]) {
  const [selection, setSelection] = useState<SelectionState | null>(null)
  const selectedIds = selection?.key === key ? selection.ids : initialIds

  const toggle = useCallback(
    (id: string, checked: boolean) => {
      setSelection((previous) => {
        const base = previous?.key === key ? previous.ids : initialIds
        const ids = checked
          ? base.includes(id)
            ? base
            : [...base, id]
          : base.filter((item) => item !== id)
        return { key, ids }
      })
    },
    [initialIds, key],
  )

  return { selectedIds, toggle }
}
