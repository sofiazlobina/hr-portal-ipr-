import { useCallback, useState } from 'react'
import type { FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { ApiError, errorMessage } from '../../api/client'
import { developmentPlansApi } from '../../api/developmentPlans'
import { Loading, RequestError } from '../../components/common/RequestState'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Input, Textarea, Select } from '../../components/ui/Input'
import { useAuth } from '../../hooks/useAuth'
import { useNotification } from '../../hooks/useNotification'
import { useRemote } from '../../hooks/useRemote'
import { planStatuses } from '../../types/hr'
import type { Activity, DevelopmentPlan, Goal, PlanCompetency } from '../../types/hr'
import { formatDate, formatProgress, parseRecordId } from '../../utils/formatters'
import { NotFound } from '../NotFound'
import styles from '../../components/common/Workspace.module.css'

const listPath = '/development-plans'
const activityTypes: Record<Activity['type'], string> = {
  course: 'Курс',
  practice: 'Практика',
  reading: 'Чтение',
}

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
    return <Details initialPlan={plan} viewerId={user?.id} manager={user?.role === 'manager'} refresh={refresh} />
  }
  if (!canEdit) {
    return (
      <div className={styles.state}>
        <p>Редактировать ИПР может только владелец черновика.</p>
        <ButtonLink to={`${listPath}/${id}`}>Открыть ИПР</ButtonLink>
      </div>
    )
  }
  return <Editor plan={plan} />
}

// Маркер "новая" сущность (опциональный, чтобы совместить с существующими из БД)
type NewGoal = Goal & { _new?: true }
type NewActivity = Activity & { _new?: true }
type NewCompetency = PlanCompetency & { _new?: true }

function Editor({ plan }: { plan?: DevelopmentPlan }) {
  const { user } = useAuth()
  const notify = useNotification()
  const [start, setStart] = useState(plan?.start_date ?? '')
  const [end, setEnd] = useState(plan?.end_date ?? '')
  const [fieldErrors, setFieldErrors] = useState<{ start?: string; end?: string }>({})
  const [goals, setGoals] = useState<NewGoal[]>(plan?.goals ?? [])
  const [competencies, setCompetencies] = useState<NewCompetency[]>(plan?.competencies ?? [])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [goalDesc, setGoalDesc] = useState('')
  const [goalDeadline, setGoalDeadline] = useState('')
  const [activityGoalId, setActivityGoalId] = useState<number | ''>('')
  const [activityType, setActivityType] = useState<Activity['type']>('course')
  const [activityDesc, setActivityDesc] = useState('')
  const [activityDeadline, setActivityDeadline] = useState('')
  const [competencyId, setCompetencyId] = useState('')
  const [currentLevel, setCurrentLevel] = useState('')
  const [targetLevel, setTargetLevel] = useState('')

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

    setSaving(true)
    setError('')
    ;(async () => {
      try {
        const values = { start_date: start, end_date: end }
        let savedPlan: DevelopmentPlan
        if (plan) {
          savedPlan = await developmentPlansApi.update(plan.id, values)
        } else {
          savedPlan = await developmentPlansApi.create({ ...values, employee_id: user.id })
        }

        for (const goal of goals) {
          if (goal._new) {
            const created = await developmentPlansApi.createGoal(savedPlan.id, {
              description: goal.description,
              deadline: goal.deadline,
            })
            const newActivities = goal.activities.filter((a) => a._new)
            for (const activity of newActivities) {
              await developmentPlansApi.createActivity(savedPlan.id, created.id, {
                type: activity.type,
                description: activity.description,
                deadline: activity.deadline,
              })
            }
          }
        }

        for (const comp of competencies) {
          if (comp._new) {
            await developmentPlansApi.addCompetency(savedPlan.id, {
              competency_id: comp.competency_id,
              current_level: comp.current_level,
              target_level: comp.target_level,
            })
          }
        }

        notify(plan ? 'Период ИПР обновлён.' : 'Черновик ИПР создан.', 'success')
        window.location.href = `${listPath}/${savedPlan.id}`
      } catch (err) {
        setError(errorMessage(err))
      } finally {
        setSaving(false)
      }
    })()
  }

  function addGoal() {
    if (!goalDesc.trim() || !goalDeadline) return
    const newGoal: NewGoal = {
      id: Date.now(),
      plan_id: plan?.id ?? 0,
      description: goalDesc,
      deadline: goalDeadline,
      is_completed: false,
      activities: [],
      _new: true,
    }
    setGoals([...goals, newGoal])
    setGoalDesc('')
    setGoalDeadline('')
  }

  function removeGoal(goalId: number) {
    setGoals((prev) => prev.filter((g) => g.id !== goalId))
  }

  function addActivity() {
    if (!activityGoalId || !activityDesc.trim() || !activityDeadline) return
    const goal = goals.find((g) => g.id === activityGoalId)
    if (!goal) return
    const newActivity: NewActivity = {
      id: Date.now(),
      goal_id: goal.id,
      type: activityType,
      description: activityDesc,
      deadline: activityDeadline,
      status: 'planned',
      completion_date: null,
      _new: true,
    }
    setGoals(
      goals.map((g) =>
        g.id === activityGoalId ? { ...g, activities: [...g.activities, newActivity] } : g
      )
    )
    setActivityDesc('')
    setActivityDeadline('')
  }

  function removeActivity(goalId: number, activityId: number) {
    setGoals(
      goals.map((g) =>
        g.id === goalId
          ? { ...g, activities: g.activities.filter((a) => a.id !== activityId) }
          : g
      )
    )
  }

  function addCompetency() {
    const compId = parseInt(competencyId)
    const cur = parseInt(currentLevel)
    const tgt = parseInt(targetLevel)
    if (!competencyId || isNaN(compId) || isNaN(cur) || isNaN(tgt)) return
    if (tgt < cur) {
      notify('Целевой уровень не может быть ниже текущего.', 'error')
      return
    }
    const newComp: NewCompetency = {
      plan_id: plan?.id ?? 0,
      competency_id: compId,
      current_level: cur,
      target_level: tgt,
      _new: true,
    }
    setCompetencies([...competencies, newComp])
    setCompetencyId('')
    setCurrentLevel('')
    setTargetLevel('')
  }

  function removeCompetency(compId: number) {
    setCompetencies((prev) => prev.filter((c) => c.competency_id !== compId))
  }

  return (
    <>
      <div className={styles.heading}>
        <div>
          <h1>{plan ? `Редактирование ИПР №${plan.id}` : 'Новый план развития'}</h1>
          <p>Укажите период, цели, мероприятия и компетенции.</p>
        </div>
      </div>
      <form className={`${styles.panel} ${styles.form}`} onSubmit={handleSubmit} noValidate aria-busy={saving}>
        <fieldset disabled={saving}>
          <h3>Период ИПР</h3>
          <Input
            label="Дата начала"
            name="start"
            type="date"
            required
            min="0001-01-01"
            max="9999-12-31"
            value={start}
            error={fieldErrors.start}
            onChange={(event) => {
              setStart(event.target.value)
              setFieldErrors((current) => ({ ...current, start: undefined }))
            }}
          />
          <Input
            label="Дата окончания"
            name="end"
            type="date"
            required
            min="0001-01-01"
            max="9999-12-31"
            value={end}
            error={fieldErrors.end}
            onChange={(event) => {
              setEnd(event.target.value)
              setFieldErrors((current) => ({ ...current, end: undefined }))
            }}
          />

          <h3>Цели</h3>
          {goals.length > 0 && (
            <ul style={{ marginBottom: '1rem' }}>
              {goals.map((goal) => (
                <li key={`goal-${goal.id}`} style={{ marginBottom: '0.5rem' }}>
                  <strong>{goal.description}</strong> · до {formatDate(goal.deadline)}
                  {goal.activities.length > 0 && (
                    <ul style={{ marginLeft: '1.5rem', marginTop: '0.25rem' }}>
                      {goal.activities.map((activity) => (
                        <li key={`act-${activity.id}`}>
                          {activityTypes[activity.type]} · {activity.description} · до {formatDate(activity.deadline)}
                          {activity._new && (
                            <Button type="button" variant="danger" onClick={() => removeActivity(goal.id, activity.id)}>
                              Удалить
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  {goal._new && (
                    <Button type="button" variant="danger" onClick={() => removeGoal(goal.id)}>
                      Удалить цель
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <Input
              label="Описание цели"
              value={goalDesc}
              onChange={(e) => setGoalDesc(e.target.value)}
              placeholder="Например: Изучить React"
            />
            <Input
              label="Срок"
              type="date"
              value={goalDeadline}
              onChange={(e) => setGoalDeadline(e.target.value)}
            />
            <Button type="button" onClick={addGoal} style={{ alignSelf: 'flex-end' }}>
              Добавить цель
            </Button>
          </div>

          <h3>Мероприятие</h3>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <Select
              label="Цель"
              value={activityGoalId}
              onChange={(e) => setActivityGoalId(e.target.value ? parseInt(e.target.value) : '')}
            >
              <option value="">Выберите цель</option>
              {goals.map((g) => (
                <option key={`opt-${g.id}`} value={g.id}>
                  {g.description}
                </option>
              ))}
            </Select>
            <Select
              label="Тип"
              value={activityType}
              onChange={(e) => setActivityType(e.target.value as Activity['type'])}
            >
              <option value="course">Курс</option>
              <option value="practice">Практика</option>
              <option value="reading">Чтение</option>
            </Select>
            <Input
              label="Описание"
              value={activityDesc}
              onChange={(e) => setActivityDesc(e.target.value)}
              placeholder="Например: Пройти курс на Coursera"
            />
            <Input
              label="Срок"
              type="date"
              value={activityDeadline}
              onChange={(e) => setActivityDeadline(e.target.value)}
            />
            <Button type="button" onClick={addActivity} style={{ alignSelf: 'flex-end' }}>
              Добавить
            </Button>
          </div>

          <h3>Компетенции</h3>
          {competencies.length > 0 && (
            <ul style={{ marginBottom: '1rem' }}>
              {competencies.map((comp) => (
                <li key={`comp-${comp.competency_id}`} style={{ marginBottom: '0.5rem' }}>
                  Компетенция №{comp.competency_id} · уровень {comp.current_level} → {comp.target_level}
                  {comp._new && (
                    <Button type="button" variant="danger" onClick={() => removeCompetency(comp.competency_id)}>
                      Удалить
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <Input
              label="ID компетенции"
              type="number"
              value={competencyId}
              onChange={(e) => setCompetencyId(e.target.value)}
              placeholder="Например: 1"
            />
            <Input
              label="Текущий уровень"
              type="number"
              min="1"
              max="5"
              value={currentLevel}
              onChange={(e) => setCurrentLevel(e.target.value)}
            />
            <Input
              label="Целевой уровень"
              type="number"
              min="1"
              max="5"
              value={targetLevel}
              onChange={(e) => setTargetLevel(e.target.value)}
            />
            <Button type="button" onClick={addCompetency} style={{ alignSelf: 'flex-end' }}>
              Добавить
            </Button>
          </div>
        </fieldset>
        {error && <p role="alert" className={styles.formError}>{error}</p>}
        <div className={styles.actions}>
          <Button type="submit" disabled={saving}>
            {saving ? 'Сохранение…' : plan ? 'Сохранить' : 'Создать'}
          </Button>
          <ButtonLink to={listPath} variant="secondary">
            Отмена
          </ButtonLink>
        </div>
      </form>
    </>
  )
}

type ReviewDecision = 'approve' | 'reject'
type WorkflowAction = 'submit' | 'return' | ReviewDecision | number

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
  const canReturn = owner && plan.status === 'rejected'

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
              <Button
                disabled={pending !== null}
                onClick={() => void run(
                  'submit',
                  () => developmentPlansApi.submit(plan.id),
                  'ИПР отправлен на согласование.',
                )}
              >
                Отправить на согласование
              </Button>
            </>
          )}
          {canReturn && (
            <Button
              disabled={pending !== null}
              onClick={() => void run(
                'return',
                () => developmentPlansApi.returnToDraft(plan.id),
                'ИПР возвращён в черновик.',
              )}
            >
              Вернуть в черновик
            </Button>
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
          <ReviewControls
            busy={pending !== null}
            onDecision={(decision, comment) => void run(
              decision,
              () => developmentPlansApi.decide(plan.id, decision, comment),
              decision === 'approve' ? 'ИПР утверждён.' : 'ИПР отклонён.',
            )}
          />
        )}
        <div>
          <h2>Цели и мероприятия</h2>
          {plan.goals.length ? (
            <ul>
              {plan.goals.map((goal) => (
                <li key={goal.id}>
                  {goal.description} · до {formatDate(goal.deadline)}
                  {goal.is_completed ? ' · выполнена' : ''}
                  {goal.activities.length > 0 && (
                    <ul>
                      {goal.activities.map((activity) => (
                        <li key={activity.id}>
                          {activityTypes[activity.type]} · {activity.description} · до {formatDate(activity.deadline)}
                          {activity.completion_date && ` · выполнено ${formatDate(activity.completion_date)}`}
                          {owner && plan.status === 'approved' && activity.status === 'planned' && (
                            <Button
                              variant="secondary"
                              className={styles.activityAction}
                              disabled={pending !== null}
                              onClick={() => void completeActivity(activity.id)}
                            >
                              {pending === activity.id ? 'Сохранение…' : 'Отметить выполненным'}
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>Целей пока нет.</p>
          )}
        </div>
        <div>
          <h2>Компетенции</h2>
          {plan.competencies.length ? (
            <ul>
              {plan.competencies.map((competency) => (
                <li key={competency.competency_id}>
                  Компетенция №{competency.competency_id} · уровень {competency.current_level} → {competency.target_level}
                </li>
              ))}
            </ul>
          ) : (
            <p>Компетенции пока не добавлены.</p>
          )}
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
      <Textarea
        label="Комментарий к решению"
        value={comment}
        error={error}
        disabled={busy}
        rows={3}
        onChange={(event) => {
          setComment(event.target.value)
          setError('')
        }}
      />
      <div className={styles.actions}>
        <Button disabled={busy} onClick={() => decide('approve')}>
          Утвердить
        </Button>
        <Button variant="danger" disabled={busy} onClick={() => decide('reject')}>
          Отклонить
        </Button>
      </div>
    </section>
  )
}