import { useEffect, useRef, useState } from 'react'

/** 文本筛选输入：本地即时输入，防抖写回 URL；回车立即提交，清除立即生效 */
export function useDebouncedFilterInput(
  appliedValue: string,
  commit: (value: string) => void,
  delay = 300,
) {
  const [input, setInput] = useState(appliedValue)
  const commitRef = useRef(commit)

  useEffect(() => {
    commitRef.current = commit
  })

  useEffect(() => {
    setInput((current) => (current.trim() === appliedValue ? current : appliedValue))
  }, [appliedValue])

  useEffect(() => {
    const trimmed = input.trim()
    if (trimmed === appliedValue) return
    const timer = window.setTimeout(() => commitRef.current(trimmed), delay)
    return () => window.clearTimeout(timer)
  }, [input, appliedValue, delay])

  return {
    value: input,
    setValue: setInput,
    submit() {
      const trimmed = input.trim()
      if (trimmed !== appliedValue) commitRef.current(trimmed)
    },
    clear() {
      setInput('')
      if (appliedValue !== '') commitRef.current('')
    },
  }
}
