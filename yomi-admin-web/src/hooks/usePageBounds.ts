import { useEffect } from 'react'

/** URL 页码超出当前数据总页数时回退到最后一页 */
export function usePageBounds(
  page: number,
  total: number | undefined,
  pageSize: number,
  onPageChange: (page: number) => void,
) {
  useEffect(() => {
    if (total === undefined) return
    const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
    if (page > totalPages) onPageChange(totalPages)
  }, [page, pageSize, total, onPageChange])
}
