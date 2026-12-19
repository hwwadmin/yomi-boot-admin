import { useEffect, useEffectEvent } from 'react'

/** URL 页码超出当前数据总页数时回退到最后一页 */
export function usePageBounds(
  page: number,
  total: number | undefined,
  pageSize: number,
  onPageChange: (page: number) => void,
) {
  const notifyPageChange = useEffectEvent(onPageChange)

  useEffect(() => {
    if (total === undefined) return
    const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
    if (page > totalPages) notifyPageChange(totalPages)
  }, [page, pageSize, total])
}
