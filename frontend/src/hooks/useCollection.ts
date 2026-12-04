import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Sort } from '../components/ui/Table'
import type { ListParams, Page } from '../types/api'
import { filterKeys, positiveInteger, readFilters } from '../utils/filters'
import type { FilterDefinition, FilterValues } from '../utils/filters'
import { useRemote } from './useRemote'

const PAGE_SIZE = 10

export function useCollection<T, Field extends string>(
  getAll: (params: ListParams<Field>, signal: AbortSignal) => Promise<Page<T>>,
  sortFields: readonly Field[],
  definition?: FilterDefinition,
) {
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params, definition), [params, definition])
  const rawPage = params.get('page') ?? ''
  const page = positiveInteger(rawPage) ? Number(rawPage) : 1
  const field = sortFields.find((key) => key === params.get('sort_by')) ?? sortFields[0]
  const order: Sort<Field>['order'] = params.get('sort_order') === 'desc' ? 'desc' : 'asc'

  const updateParams = useCallback((patch: FilterValues, replace = false) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (next.toString() !== params.toString()) setParams(next, { replace })
  }, [params, setParams])

  const load = useCallback(async (signal: AbortSignal) => {
    const query = { ...filters, page, per_page: PAGE_SIZE, sort_by: field, sort_order: order }
    const response = await getAll(query, signal)
    const lastPage = Math.max(1, response.total_pages)
    if (page > lastPage && !signal.aborted) updateParams({ page: lastPage === 1 ? '' : String(lastPage) }, true)
    return response
  }, [getAll, filters, page, field, order, updateParams])

  const remote = useRemote(load)
  const changeFilters = useCallback((patch: FilterValues) => updateParams({ ...patch, page: '' }), [updateParams])

  return {
    ...remote,
    filters,
    changeFilters,
    resetFilters: () => changeFilters(Object.fromEntries(filterKeys(definition).map((key) => [key, '']))),
    sort: { field, order },
    setPage: (next: number) => updateParams({ page: next === 1 ? '' : String(next) }),
    changeSort: (next: Field) => updateParams({
      sort_by: next, sort_order: field === next && order === 'asc' ? 'desc' : 'asc', page: '',
    }),
  }
}
