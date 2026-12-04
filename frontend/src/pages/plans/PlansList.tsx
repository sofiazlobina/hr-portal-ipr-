import { Link } from 'react-router-dom'
import { developmentPlansApi } from '../../api/developmentPlans'
import type { PlanSort } from '../../api/developmentPlans'
import { CollectionTable } from '../../components/common/CollectionTable'
import { FiltersPanel } from '../../components/common/FiltersPanel'
import { Button, ButtonLink } from '../../components/ui/Button'
import type { Column } from '../../components/ui/Table'
import { useAuth } from '../../hooks/useAuth'
import { useCollection } from '../../hooks/useCollection'
import { useDelete } from '../../hooks/useDelete'
import { planStatuses } from '../../types/hr'
import type { DevelopmentPlan } from '../../types/hr'
import { formatDate, formatProgress } from '../../utils/formatters'
import { idRange } from '../../utils/filters'
import type { FilterDefinition } from '../../utils/filters'
import styles from '../../components/common/Workspace.module.css'

const sortFields: readonly PlanSort[] = ['id', 'status', 'start_date', 'created_at']
const filterDefinition: FilterDefinition = {
  searchPlaceholder: 'Цель или комментарий',
  controls: [
    {
      kind: 'select', key: 'status_filter', label: 'Статус', allLabel: 'Все статусы',
      options: Object.entries(planStatuses).map(([value, label]) => ({ value, label })),
    },
    {
      kind: 'range', label: 'Дата начала', format: 'date',
      from: { key: 'start_date_from', label: 'Дата начала от' },
      to: { key: 'start_date_to', label: 'Дата начала до' },
    },
    idRange,
  ],
}
const baseColumns: Column<DevelopmentPlan, PlanSort>[] = [
  { key: 'id', title: 'ИПР', sortBy: 'id', render: (plan) => <Link to={`/development-plans/${plan.id}`}>ИПР №{plan.id}</Link> },
  { key: 'employee', title: 'ID сотрудника', render: (plan) => plan.employee_id },
  { key: 'status', title: 'Статус', sortBy: 'status', render: (plan) => <span className={styles.badge}>{planStatuses[plan.status]}</span> },
  { key: 'start', title: 'Начало', sortBy: 'start_date', render: (plan) => formatDate(plan.start_date) },
  { key: 'end', title: 'Окончание', render: (plan) => formatDate(plan.end_date) },
  { key: 'progress', title: 'Прогресс', render: (plan) => formatProgress(plan.progress) },
]

export function PlansList() {
  const { user } = useAuth()
  const collection = useCollection(developmentPlansApi.getAll, sortFields, filterDefinition)
  const { deletingId, deleteRecord } = useDelete(developmentPlansApi.delete, collection.refresh, 'Черновик ИПР удалён.')

  const actions: Column<DevelopmentPlan, PlanSort> = {
    key: 'actions', title: 'Действия',
    render: (plan) => plan.status === 'draft' && plan.employee_id === user?.id ? (
      <div className={styles.actions}>
        <ButtonLink variant="secondary" to={`/development-plans/${plan.id}/edit`}>Редактировать</ButtonLink>
        <Button variant="danger" disabled={deletingId !== null} onClick={() => void deleteRecord(plan.id, `Удалить черновик ИПР №${plan.id} вместе с его содержимым?`)}>
          {deletingId === plan.id ? 'Удаление…' : 'Удалить'}
        </Button>
      </div>
    ) : '-',
  }

  return (
    <>
      <div className={styles.heading}>
        <div><h1>Планы развития</h1><p>Ваши индивидуальные планы и планы сотрудников, к которым у вас есть доступ.</p></div>
        <ButtonLink to="/development-plans/new">Создать ИПР</ButtonLink>
      </div>
      <FiltersPanel
        definition={filterDefinition} values={collection.filters}
        onChange={collection.changeFilters} onReset={collection.resetFilters}
      />
      <CollectionTable collection={collection} columns={[...baseColumns, actions]} label="Список планов развития" />
    </>
  )
}
