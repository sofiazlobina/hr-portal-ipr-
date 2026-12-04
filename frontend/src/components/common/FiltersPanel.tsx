import { useEffect, useState } from 'react'
import type { FilterControl, FilterDefinition, FilterValues } from '../../utils/filters'
import { rangeError } from '../../utils/filters'
import { formatDate } from '../../utils/formatters'
import { Button } from '../ui/Button'
import { Input, Select } from '../ui/Input'
import styles from './Workspace.module.css'

type ChangeFilters = (values: FilterValues) => void
type Range = Extract<FilterControl, { kind: 'range' }>

export function FiltersPanel({ definition, values, onChange, onReset }: {
  definition: FilterDefinition
  values: FilterValues
  onChange: ChangeFilters
  onReset: () => void
}) {
  const [searchDraft, setSearchDraft] = useState<{ source: string; value: string }>()
  const [resetCount, setResetCount] = useState(0)
  const appliedSearch = values.search ?? ''
  if (searchDraft && searchDraft.source !== appliedSearch) setSearchDraft(undefined)
  const search = searchDraft?.source === appliedSearch ? searchDraft.value : appliedSearch
  const term = search.trim()
  const searchError = [...term].length === 1 ? 'Введите минимум два символа для поиска.' : undefined

  useEffect(() => {
    if (searchError || term === appliedSearch) return
    const timer = window.setTimeout(() => onChange({ search: term }), 500)
    return () => window.clearTimeout(timer)
  }, [term, appliedSearch, searchError, onChange])

  const badges = Object.entries(values).map(([key, value]) => {
    if (key === 'search') return { key, text: `Поиск: ${value}` }
    for (const control of definition.controls) {
      if (control.kind === 'select' && control.key === key) {
        const option = control.options.find((entry) => entry.value === value)
        return { key, text: `${control.label}: ${option?.label ?? value}` }
      }
      if (control.kind === 'range') {
        const bound = [control.from, control.to].find((entry) => entry.key === key)
        if (bound) return { key, text: `${bound.label}: ${control.format === 'date' ? formatDate(value) : value}` }
      }
    }
    return { key, text: value }
  })

  function reset() {
    setSearchDraft(undefined)
    setResetCount((current) => current + 1)
    onReset()
  }

  return (
    <section className={`${styles.panel} ${styles.filterPanel}`} aria-label="Фильтры">
      <div className={styles.filters}>
        <div className={styles.search}>
          <Input label="Поиск" type="search" placeholder={definition.searchPlaceholder} value={search} error={searchError} onChange={(event) => {
            setSearchDraft({ source: appliedSearch, value: event.target.value })
          }} />
        </div>
        {definition.controls.map((control) => control.kind === 'select' ? (
          <Select key={control.key} label={control.label} value={values[control.key] ?? ''} onChange={(event) => {
            onChange({ [control.key]: event.target.value })
          }}>
            <option value="">{control.allLabel}</option>
            {control.options.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </Select>
        ) : (
          <RangeFields key={`${control.from.key}-${resetCount}`} control={control} values={values} onChange={onChange} />
        ))}
        <Button variant="secondary" onClick={reset}>Сбросить фильтры</Button>
      </div>
      {badges.length > 0 && (
        <ul className={styles.filterBadges} aria-label="Активные фильтры">
          {badges.map(({ key, text }) => (
            <li key={key}>
              <button type="button" className={styles.filterChip} aria-label={`Убрать фильтр «${text}»`} onClick={() => {
                if (key === 'search') setSearchDraft(undefined)
                onChange({ [key]: '' })
              }}>
                {text} <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function RangeFields({ control, values, onChange }: {
  control: Range
  values: FilterValues
  onChange: ChangeFilters
}) {
  const appliedFrom = values[control.from.key] ?? ''
  const appliedTo = values[control.to.key] ?? ''
  const source = `${appliedFrom}/${appliedTo}`
  const [draft, setDraft] = useState<{ source: string; from: string; to: string }>()
  if (draft && draft.source !== source) setDraft(undefined)
  const from = draft?.source === source ? draft.from : appliedFrom
  const to = draft?.source === source ? draft.to : appliedTo
  const error = rangeError(control, from, to)

  function change(nextFrom: string, nextTo: string) {
    const invalid = rangeError(control, nextFrom, nextTo)
    if (invalid) {
      setDraft({ source, from: nextFrom, to: nextTo })
      return
    }
    setDraft(undefined)
    onChange({ [control.from.key]: nextFrom, [control.to.key]: nextTo })
  }

  const input = control.format === 'number'
    ? { type: 'number', min: 1, max: 2_147_483_647, step: 1 }
    : { type: 'date', min: '0001-01-01', max: '9999-12-31' }

  return (
    <div role="group" aria-label={control.label} className={styles.filterRange}>
      <div className={styles.rangeFields}>
        <Input {...input} label={control.from.label} value={from} onChange={(event) => change(event.target.value, to)} />
        <Input {...input} label={control.to.label} value={to} onChange={(event) => change(from, event.target.value)} />
      </div>
      {error && <p role="alert" className={styles.filterError}>{error}</p>}
    </div>
  )
}
