import { departmentsApi } from '../api/departments'
import type { DepartmentSort } from '../api/departments'
import { CollectionTable } from '../components/common/CollectionTable'
import { FiltersPanel } from '../components/common/FiltersPanel'
import type { Column } from '../components/ui/Table'
import { useCollection } from '../hooks/useCollection'
import type { Department } from '../types/hr'
import { idRange } from '../utils/filters'
import type { FilterDefinition } from '../utils/filters'
import styles from '../components/common/Workspace.module.css'

const sortFields: readonly DepartmentSort[] = ['name', 'id']
const filterDefinition: FilterDefinition = { searchPlaceholder: 'Название отдела', controls: [idRange] }

const columns: Column<Department, DepartmentSort>[] = [
  { key: 'id', title: 'ID', sortBy: 'id', render: (department) => department.id },
  { key: 'name', title: 'Название', sortBy: 'name', render: (department) => department.name },
]

export function Departments() {
  const collection = useCollection(departmentsApi.getAll, sortFields, filterDefinition)
  return (
    <>
      <div className={styles.heading}><h1>Отделы</h1></div>
      <FiltersPanel
        definition={filterDefinition} values={collection.filters}
        onChange={collection.changeFilters} onReset={collection.resetFilters}
      />
      <CollectionTable collection={collection} columns={columns} label="Список отделов" />
    </>
  )
}
