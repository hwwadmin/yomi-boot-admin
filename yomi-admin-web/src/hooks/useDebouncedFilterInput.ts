import { useEffect, useEffectEvent, useState } from 'react'

export interface DebouncedFilterInput {
  value: string
  setValue: (value: string) => void
  submit: () => boolean
  clear: () => void
}

/** 文本筛选输入：本地即时输入，防抖写回 URL；回车立即提交，清除立即生效 */
export function useDebouncedFilterInput(
  appliedValue: string,
  commit: (value: string) => void,
  delay = 300,
): DebouncedFilterInput {
  const [input, setInput] = useState(appliedValue)
  const [prevApplied, setPrevApplied] = useState(appliedValue)
  const commitEvent = useEffectEvent((value: string) => commit(value))

  // 外部 URL 值变化时在渲染期同步本地输入，避免额外的同步 effect
  if (appliedValue !== prevApplied) {
    setPrevApplied(appliedValue)
    if (input.trim() !== appliedValue) setInput(appliedValue)
  }

  useEffect(() => {
    const trimmed = input.trim()
    if (trimmed === appliedValue) return
    const timer = window.setTimeout(() => commitEvent(trimmed), delay)
    return () => window.clearTimeout(timer)
  }, [input, appliedValue, delay])

  return {
    value: input,
    setValue: setInput,
    submit() {
      const trimmed = input.trim()
      if (trimmed === appliedValue) return false
      commit(trimmed)
      return true
    },
    clear() {
      setInput('')
      if (appliedValue !== '') commit('')
    },
  }
}
