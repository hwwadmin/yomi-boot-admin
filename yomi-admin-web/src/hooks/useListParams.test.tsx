import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it } from 'vitest'

import { useListParams, type ListParamParsers } from '@/hooks/useListParams'
import {
  createEnumParamParser,
  normalizeStatus,
  parsePageSizeParam,
  parseStatusParam,
} from '@/lib/listParsers'
import type { Status } from '@/api/types'

type Params = {
  page: number
  pageSize: number
  keyword: string
  status: Status | ''
}

const DEFAULTS: Params = { page: 1, pageSize: 10, keyword: '', status: '' }
const PARSERS: ListParamParsers<Params> = {
  pageSize: parsePageSizeParam,
  status: parseStatusParam,
}

function createWrapper(url: string) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <MemoryRouter initialEntries={[url]}>{children}</MemoryRouter>
  }
}

function useProbe() {
  return {
    list: useListParams<Params>(DEFAULTS, PARSERS),
    location: useLocation(),
  }
}

describe('useListParams', () => {
  it('falls back to defaults for invalid runtime values', () => {
    const { result } = renderHook(useProbe, {
      wrapper: createWrapper('/roles?page=bad&pageSize=99&status=UNKNOWN'),
    })

    expect(result.current.list[0]).toEqual(DEFAULTS)
  })

  it('reads valid values and writes updates back to the URL', async () => {
    const { result } = renderHook(useProbe, {
      wrapper: createWrapper('/roles?page=3&pageSize=20&keyword=ops&status=ENABLED'),
    })

    expect(result.current.list[0]).toEqual({
      page: 3,
      pageSize: 20,
      keyword: 'ops',
      status: 'ENABLED',
    })

    await act(async () => {
      result.current.list[1]({ keyword: 'new', status: '' }, { resetPage: true })
    })

    const search = new URLSearchParams(result.current.location.search)
    expect(search.get('page')).toBeNull()
    expect(search.get('pageSize')).toBe('20')
    expect(search.get('keyword')).toBe('new')
    expect(search.get('status')).toBeNull()
    expect(result.current.list[0]).toEqual({
      page: 1,
      pageSize: 20,
      keyword: 'new',
      status: '',
    })
  })

  it('keeps patches from consecutive updates in the same tick', async () => {
    const { result } = renderHook(useProbe, {
      wrapper: createWrapper('/roles'),
    })

    await act(async () => {
      result.current.list[1]({ keyword: 'ops' }, { resetPage: true })
      result.current.list[1]({ status: 'ENABLED' }, { resetPage: true })
    })

    expect(result.current.list[0]).toEqual({
      ...DEFAULTS,
      keyword: 'ops',
      status: 'ENABLED',
    })
  })
})

describe('list param parsers', () => {
  it('validates enum values at runtime', () => {
    const parseType = createEnumParamParser(['MENU', 'API'] as const)
    expect(parseStatusParam('ENABLED')).toBe('ENABLED')
    expect(parseStatusParam('')).toBe('')
    expect(parseStatusParam('UNKNOWN')).toBeUndefined()
    expect(parseType('API')).toBe('API')
    expect(parseType('OTHER')).toBeUndefined()
    expect(normalizeStatus('DISABLED')).toBe('DISABLED')
    expect(normalizeStatus('other')).toBe('')
  })
})
