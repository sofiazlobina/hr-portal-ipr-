export type FilterValues = Record<string, string>
export type FilterOption = { value: string; label: string }
type Bound = { key: string; label: string }

export type FilterControl =
  | { kind: 'select'; key: string; label: string; allLabel: string; options: readonly FilterOption[] }
  | { kind: 'range'; label: string; format: 'number' | 'date'; from: Bound; to: Bound }

export interface FilterDefinition {
  searchPlaceholder: string
  controls: readonly FilterControl[]
}

export const idRange = {
  kind: 'range', label: 'Диапазон ID', format: 'number',
  from: { key: 'min_id', label: 'ID от' },
  to: { key: 'max_id', label: 'ID до' },
} as const

export function positiveInteger(value: string) {
  return /^[1-9]\d*$/.test(value) && Number(value) <= 2_147_483_647
}

function validBound(value: string, format: 'number' | 'date') {
  if (!value) return true
  if (format === 'number') return positiveInteger(value)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false
  const date = new Date(value)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

export function rangeError(control: Extract<FilterControl, { kind: 'range' }>, from: string, to: string) {
  if (!validBound(from, control.format) || !validBound(to, control.format)) {
    return control.format === 'number' ? 'Укажите целый ID от 1 до 2147483647.' : 'Укажите корректную дату.'
  }
  if (from && to && (control.format === 'number' ? Number(from) > Number(to) : from > to)) {
    return 'Нижняя граница не может быть больше верхней.'
  }
  return ''
}

export function readFilters(params: URLSearchParams, definition?: FilterDefinition) {
  const values: FilterValues = {}
  if (!definition) return values

  const search = params.get('search')?.trim()
  if (search && [...search].length >= 2) values.search = search

  for (const control of definition.controls) {
    if (control.kind === 'select') {
      const value = params.get(control.key)
      if (value && control.options.some((option) => option.value === value)) values[control.key] = value
    } else {
      const from = params.get(control.from.key) ?? ''
      const to = params.get(control.to.key) ?? ''
      if (rangeError(control, from, to)) continue
      if (from) values[control.from.key] = from
      if (to) values[control.to.key] = to
    }
  }
  return values
}

export function filterKeys(definition?: FilterDefinition) {
  if (!definition) return []
  return ['search', ...definition.controls.flatMap((control) => (
    control.kind === 'select' ? [control.key] : [control.from.key, control.to.key]
  ))]
}
