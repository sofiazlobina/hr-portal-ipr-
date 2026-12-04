import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/client'
import { developmentPlansApi } from '../../api/developmentPlans'
import { Loading, RequestError } from '../../components/common/RequestState'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Input, Textarea } from '../../components/ui/Input'
import { useAuth } from '../../hooks/useAuth'
import { useNotification } from '../../hooks/useNotification'
import { useRemote } from '../../hooks/useRemote'
import { useSave } from '../../hooks/useSave'
import { planStatuses } from '../../types/hr'
import type { Activity, DevelopmentPlan } from '../../types/hr'
import { formatDate, formatProgress, parseRecordId } from '../../utils/formatters'
import { NotFound } from '../NotFound'
import styles from '../../components/common/Workspace.module.css'

const listPath = '/development-plans'
const activityTypes: Record<Activity['type'], string> = { course: 'Курс', practice: 'Практика', reading: 'Чтение' }

export function PlanRecord({ mode }: { mode: 'form' | 'details' }) {
  const { id } = useParams()
  if (id === undefined && mode === 'form') return <Editor />
  const recordId = id === undefined ? null : parseRecordId(id)
  return recordId ? <RecordLoader key={recordId} id={recordId} mode={mode} /> : <NotFound />
}

function RecordLoader({ id, mode }: { id: number; mode: 'form' | 'details' }) {
  const { user } = useAuth()
  const load = useCallback((signal: AbortSignal) => developmentPlansApi.getById(id, signal), [id])
  const { result, refresh } = useRemote(load)
  if (!result) return <Loading />
  if (!result.data) return <RequestError message={result.error} retry={refresh} />

  const plan = result.data
  const canEdit = plan.employee_id === user?.id && plan.status === 'draft'
  if (mode === 'details') {
    return (
      <Details initialPlan={plan} viewerId={user?.id} manager={user?.role === 'manager'} refresh={refresh} />
    )
  }
  if (!canEdit) {
    return <div className={styles.state}><p>Редактировать ИПР может владелец черновика.</p><ButtonLink to={`${listPath}/${id}`}>Открыть ИПР</ButtonLink></div>
  }
  return <Editor plan={plan} />
}

function Editor({ plan }: { plan?: DevelopmentPlan }) {
  const { user } = useAuth()
  const [start, setStart] = useState(plan?.start_date ?? '')
  const [end, setEnd] = useState(plan?.end_date ?? '')
  const [fieldErrors, setFieldErrors] = useState<{ start?: string; end?: string }>({})
  const { pending, error, save } = useSave(listPath)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    const errors: typeof fieldErrors = {}
    const validDate = /^\d{4}-\d{2}-\d{2}$/
    if (!validDate.test(start) || start.startsWith('0000-')) {
      errors.start = 'Укажите дату начала.'
    }
    if (!validDate.test(end) || end.startsWith('0000-')) {
      errors.end = 'Укажите дату окончания.'
    } else if (!errors.start && end < start) {
      errors.end = 'Дата окончания не может быть раньше даты начала.'
    }
    setFieldErrors(errors)
    if (errors.start || errors.end) return

    const values = { start_date: start, end_date: end }
    void save(
      () => plan ? developmentPlansApi.update(plan.id, values) : developmentPlansApi.create({ ...values, employee_id: user.id }),
      plan ? 'Период ИПР обновлён.' : 'Черновик ИПР создан.',
    )
  }

  return (
    <>
      <div className={styles.heading}>
        <div><h1>{plan ? `Редактирование ИПР №${plan.id}` : 'Новый план развития'}</h1><p>Укажите период индивидуального плана.</p></div>
      </div>
      <form className={`${styles.panel} ${styles.form}`} onSubmit={handleSubmit} noValidate aria-busy={pending}>
        <fieldset disabled={pending}>
          <Input label="Дата начала" name="start" type="date" required min="0001-01-01" max="9999-12-31" value={start} error={fieldErrors.start} onChange={(event) => {
            setStart(event.target.value)
            setFieldErrors((current) => ({ ...current, start: undefined }))
          }} />
          <Input label="Дата окончания" name="end" type="date" required min="0001-01-01" max="9999-12-31" value={end} error={fieldErrors.end} onChange={(event) => {
            setEnd(event.target.value)
            setFieldErrors((current) => ({ ...current, end: undefined }))
          }} />
        </fieldset>
        {error && <p role="alert" className={styles.formError}>{error}</p>}
        <div className={styles.actions}>
          <Button type="submit" disabled={pending}>{pending ? 'Сохранение…' : plan ? 'Сохранить' : 'Создать'}</Button>
          <ButtonLink to={listPath} variant="secondary">Отмена</ButtonLink>
        </div>
      </form>
    </>
  )
}

type ReviewDecision = 'approve' | 'reject'
type WorkflowAction = 'submit' | ReviewDecision | number

function Details({ initialPlan, viewerId, manager, refresh }: {
  initialPlan: DevelopmentPlan
  viewerId: number | undefined
  manager: boolean
  refresh: () => void
}) {
  const [plan, setPlan] = useState(initialPlan)
  const [pending, setPending] = useState<WorkflowAction | null>(null)
  const notify = useNotification()
  const owner = plan.employee_id === viewerId
  const canEdit = owner && plan.status === 'draft'
  const canReview = manager && !owner && plan.status === 'pending'

  async function run(
    action: WorkflowAction,
    request: () => Promise<DevelopmentPlan>,
    message: string | ((updated: DevelopmentPlan) => string),
  ) {
    if (pending !== null) return
    setPending(action)
    try {
      const updated = await request()
      setPlan(updated)
      notify(typeof message === 'string' ? message : message(updated), 'success')
    } catch (error) {
      notify(errorMessage(error), 'error')
      if (error instanceof ApiError && [400, 409].includes(error.status ?? 0)) refresh()
    } finally {
      setPending(null)
    }
  }

  function completeActivity(id: number) {
    return run(id, () => developmentPlansApi.completeActivity(plan.id, id), (updated) => (
      updated.status === 'completed' ? 'Мероприятие выполнено. ИПР завершён.' : 'Мероприятие выполнено.'
    ))
  }

  return (
    <>
      <div className={styles.heading}>
        <h1>ИПР №{plan.id}</h1>
        <div className={styles.actions}>
          <ButtonLink variant="secondary" to={listPath}>К списку</ButtonLink>
          {canEdit && (
            <>
              <ButtonLink variant="secondary" to={`${listPath}/${plan.id}/edit`}>Редактировать</ButtonLink>
              <Button disabled={pending !== null} onClick={() => void run(
                'submit', () => developmentPlansApi.submit(plan.id), 'ИПР отправлен на согласование.',
              )}>Отправить на согласование</Button>
            </>
          )}
        </div>
      </div>
      <section className={`${styles.panel} ${styles.details}`} aria-label="Содержание ИПР">
        <dl className={styles.meta}>
          <div><dt>Статус</dt><dd><span className={styles.badge}>{planStatuses[plan.status]}</span></dd></div>
          <div><dt>Сотрудник</dt><dd>№{plan.employee_id}</dd></div>
          <div><dt>Период</dt><dd>{formatDate(plan.start_date)} - {formatDate(plan.end_date)}</dd></div>
          <div><dt>Прогресс</dt><dd>{formatProgress(plan.progress)}</dd></div>
          {plan.manager_comment && <div><dt>Комментарий руководителя</dt><dd>{plan.manager_comment}</dd></div>}
        </dl>
        {canReview && (
          <ReviewControls busy={pending !== null} onDecision={(decision, comment) => void run(
            decision, () => developmentPlansApi.decide(plan.id, decision, comment),
            decision === 'approve' ? 'ИПР утверждён.' : 'ИПР отклонён.',
          )} />
        )}
        <div>
          <h2>Цели и мероприятия</h2>
          {plan.goals.length ? <ul>{plan.goals.map((goal) => (
            <li key={goal.id}>
              {goal.description} · до {formatDate(goal.deadline)}{goal.is_completed ? ' · выполнена' : ''}
              {goal.activities.length > 0 && <ul>{goal.activities.map((activity) => (
                <li key={activity.id}>
                  {activityTypes[activity.type]} · {activity.description} · до {formatDate(activity.deadline)}
                  {activity.completion_date && ` · выполнено ${formatDate(activity.completion_date)}`}
                  {owner && plan.status === 'approved' && activity.status === 'planned' && (
                    <Button variant="secondary" className={styles.activityAction} disabled={pending !== null} onClick={() => void completeActivity(activity.id)}>
                      {pending === activity.id ? 'Сохранение…' : 'Отметить выполненным'}
                    </Button>
                  )}
                </li>
              ))}</ul>}
            </li>
          ))}</ul> : <p>Целей пока нет.</p>}
        </div>
        <div>
          <h2>Компетенции</h2>
          {plan.competencies.length ? <ul>{plan.competencies.map((competency) => (
            <li key={competency.competency_id}>Компетенция №{competency.competency_id} · уровень {competency.current_level} → {competency.target_level}</li>
          ))}</ul> : <p>Компетенции пока не добавлены.</p>}
        </div>
      </section>
    </>
  )
}

function ReviewControls({ busy, onDecision }: {
  busy: boolean
  onDecision: (decision: ReviewDecision, comment: string) => void
}) {
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')

  function decide(decision: ReviewDecision) {
    const text = comment.trim()
    if (decision === 'reject' && !text) {
      setError('Укажите причину отклонения.')
      return
    }
    setError('')
    onDecision(decision, text)
  }

  return (
    <section aria-label="Решение по ИПР" className={styles.review}>
      <Textarea label="Комментарий к решению" value={comment} error={error} disabled={busy} rows={3} onChange={(event) => {
        setComment(event.target.value)
        setError('')
      }} />
      <div className={styles.actions}>
        <Button disabled={busy} onClick={() => decide('approve')}>Утвердить</Button>
        <Button variant="danger" disabled={busy} onClick={() => decide('reject')}>Отклонить</Button>
      </div>
    </section>
  )
}
