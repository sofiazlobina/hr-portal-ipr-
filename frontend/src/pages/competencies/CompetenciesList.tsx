import { competenciesApi } from '../../api/competencies'
import type { CompetencySort } from '../../api/competencies'
import { CollectionTable } from '../../components/common/CollectionTable'
import { FiltersPanel } from '../../components/common/FiltersPanel'
import { Button, ButtonLink } from '../../components/ui/Button'
import type { Column } from '../../components/ui/Table'
import { useAuth } from '../../hooks/useAuth'
import { useCollection } from '../../hooks/useCollection'
import { useDelete } from '../../hooks/useDelete'
import type { Competency } from '../../types/hr'
import { idRange } from '../../utils/filters'
import type { FilterDefinition } from '../../utils/filters'
import styles from '../../components/common/Workspace.module.css'

const sortFields: readonly CompetencySort[] = ['id', 'name']
const filterDefinition: FilterDefinition = {
  searchPlaceholder: 'Название или описание',
  controls: [
    {
      kind: 'select', key: 'has_description', label: 'Описание', allLabel: 'Все записи',
      options: [{ value: 'true', label: 'С описанием' }, { value: 'false', label: 'Без описания' }],
    },
    idRange,
  ],
}
const baseColumns: Column<Competency, CompetencySort>[] = [
  { key: 'id', title: 'ID', sortBy: 'id', render: (row) => row.id },
  { key: 'name', title: 'Название', sortBy: 'name', render: (row) => <strong>{row.name}</strong> },
  { key: 'description', title: 'Описание', render: (row) => row.description || '-' },
]

export function CompetenciesList() {
  const { user } = useAuth()
  const canManage = user?.role === 'hr'
  const collection = useCollection(competenciesApi.getAll, sortFields, filterDefinition)
  const { deletingId, deleteRecord } = useDelete(competenciesApi.delete, collection.refresh, 'Компетенция удалена.')

  const actions: Column<Competency, CompetencySort> = {
    key: 'actions', title: 'Действия',
    render: (row) => (
      <div className={styles.actions}>
        <ButtonLink variant="secondary" to={`/competencies/${row.id}/edit`}>Редактировать</ButtonLink>
        <Button variant="danger" disabled={deletingId !== null} onClick={() => void deleteRecord(row.id, `Удалить компетенцию «${row.name}»?`)}>
          {deletingId === row.id ? 'Удаление…' : 'Удалить'}
        </Button>
      </div>
    ),
  }

  return (
    <>
      <div className={styles.heading}>
        <div><h1>Компетенции</h1><p>Справочник навыков для планов развития.</p></div>
        {canManage && <ButtonLink to="/competencies/new">Добавить компетенцию</ButtonLink>}
      </div>
      <FiltersPanel
        definition={filterDefinition} values={collection.filters}
        onChange={collection.changeFilters} onReset={collection.resetFilters}
      />
      <CollectionTable collection={collection} columns={canManage ? [...baseColumns, actions] : baseColumns} label="Список компетенций" />
    </>
  )
}
