"""Права, бизнес-правила и транзакции ИПР."""
import logging
from contextlib import contextmanager
from datetime import date, datetime, timezone
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload
from app.exceptions.custom_exceptions import BusinessLogicError, ConflictError, ForbiddenError, NotFoundError
from app.models import DevelopmentPlan, Goal, User
from app.schemas.development_plan import DevelopmentPlanResponse


logger = logging.getLogger('uvicorn.error.ipr')


def fail(message, status=400):
    raise HTTPException(status_code=status, detail=message)


def loaded(query):
    return query.options(
        selectinload(DevelopmentPlan.goals).selectinload(Goal.activities),
        selectinload(DevelopmentPlan.competencies),
    )


def visible_employee_ids(db, user):
    """Возвращает ID сотрудников, чьи планы видит текущий пользователь."""
    if user.role == 'employee':
        # Employee видит только свои планы
        return [user.id]
    
    elif user.role == 'manager':
        # Manager видит свои планы + планы прямых подчинённых
        ids = [user.id]
        ids += [row[0] for row in db.query(User.id).filter(
            User.manager_id == user.id, User.is_active.is_(True)
        ).all()]
        return ids
    
    else:  # hr
        # HR видит планы ВСЕХ активных сотрудников
        return [row[0] for row in db.query(User.id).filter(
            User.is_active.is_(True)
        ).all()]


def get_plan(db, plan_id, user, *, edit=False, lock=False):
    query = db.query(DevelopmentPlan).filter(DevelopmentPlan.id == plan_id)
    if lock:
        query = query.populate_existing().with_for_update()
    plan = loaded(query).first()
    if plan is None:
        raise NotFoundError('ИПР')
    if edit:
        if plan.employee_id != user.id:
            raise ForbiddenError('Изменять ИПР может только его владелец')
    elif plan.employee_id not in visible_employee_ids(db, user):
        raise ForbiddenError('Нет доступа к этому ИПР')
    return plan


def draft(db, plan_id, user):
    plan = get_plan(db, plan_id, user, edit=True, lock=True)
    if plan.status != 'draft':
        fail('Изменять и удалять содержание можно только в статусе draft')
    return plan


def get_goal(plan, goal_id):
    goal = next((g for g in plan.goals if g.id == goal_id), None)
    if goal is None:
        fail('Цель не найдена в этом ИПР', 404)
    return goal


def get_activity(goal, activity_id):
    activity = next((a for a in goal.activities if a.id == activity_id), None)
    if activity is None:
        fail('Мероприятие не найдено у этой цели', 404)
    return activity


def validate_dates(plan):
    if plan.end_date < plan.start_date:
        raise BusinessLogicError('Дата окончания не может быть раньше даты начала')
    for goal in plan.goals:
        if not plan.start_date <= goal.deadline <= plan.end_date:
            raise BusinessLogicError('Срок каждой цели должен находиться в периоде ИПР')
        for activity in goal.activities:
            if not plan.start_date <= activity.deadline <= goal.deadline:
                raise BusinessLogicError('Срок мероприятия должен быть между началом ИПР и сроком цели')


def save(db, plan=None):
    if plan is not None:
        plan.updated_at = datetime.now(timezone.utc)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise ConflictError('Изменение конфликтует с данными в базе') from error


@contextmanager
def rollback_on_error(db):
    try:
        yield
    except Exception:
        db.rollback()
        raise


def commit_plan_change(db, plan):
    plan.updated_at = datetime.now(timezone.utc)
    # Фиксируем состояние этого запроса до освобождения блокировки.
    result = DevelopmentPlanResponse.model_validate(plan)
    save(db)
    return result


def apply_submission(plan, manager):
    if plan.status != 'draft':
        raise BusinessLogicError('Отправить на согласование можно только черновик')
    if manager is None or not manager.is_active or manager.role != 'manager' or manager.id == plan.employee_id:
        raise BusinessLogicError('Нужен действующий непосредственный руководитель с ролью manager')
    if not plan.goals or any(not goal.activities for goal in plan.goals) or not plan.competencies:
        raise BusinessLogicError('Нужны хотя бы одна цель, мероприятие у каждой цели и одна компетенция')
    validate_dates(plan)
    plan.status = 'pending'


def submit(db, plan_id, user):
    with rollback_on_error(db):
        plan = get_plan(db, plan_id, user, edit=True, lock=True)
        manager = db.get(User, user.manager_id) if user.manager_id else None
        apply_submission(plan, manager)
        manager_id = manager.id
        result = commit_plan_change(db, plan)
    logger.info('Plan submitted: plan_id=%s employee_id=%s manager_id=%s',
                plan_id, result.employee_id, manager_id)
    return result


def apply_decision(plan, reviewer, manager_id, status, comment):
    if reviewer.role != 'manager' or reviewer.id == plan.employee_id or manager_id != reviewer.id:
        raise ForbiddenError('Решение принимает непосредственный руководитель, самосогласование запрещено')
    if plan.status != 'pending':
        raise BusinessLogicError('Решение возможно только для плана в статусе pending')
    if status == 'rejected' and not (comment and comment.strip()):
        raise BusinessLogicError('При отклонении ИПР нужен комментарий')
    plan.status = status
    plan.manager_comment = comment


def decision(db, plan_id, user, status, comment):
    with rollback_on_error(db):
        plan = get_plan(db, plan_id, user, lock=True)
        owner = db.get(User, plan.employee_id)
        reviewer_id = user.id
        apply_decision(plan, user, owner.manager_id, status, comment)
        result = commit_plan_change(db, plan)
    logger.info('Plan reviewed: plan_id=%s reviewer_id=%s status=%s', plan_id, reviewer_id, result.status)
    return result


def apply_completion(plan, activity_id, completed_on, today):
    if plan.status != 'approved':
        raise BusinessLogicError('Отмечать выполнение можно только в утверждённом плане')

    activities = [activity for goal in plan.goals for activity in goal.activities]
    activity = next((entry for entry in activities if entry.id == activity_id), None)
    if activity is None:
        raise NotFoundError('Пункт ИПР', activity_id)
    if activity.status == 'completed':
        raise BusinessLogicError('Мероприятие уже выполнено')
    if not plan.start_date <= completed_on <= today:
        raise BusinessLogicError('Дата выполнения должна быть от начала ИПР до сегодняшнего дня')

    activity.status = 'completed'
    activity.completion_date = completed_on
    if all(entry.status == 'completed' for entry in activities):
        plan.status = 'completed'


def complete(db, plan_id, user, request):
    today = date.today()
    completed_on = request.completion_date or today

    with rollback_on_error(db):
        # Все изменения одного ИПР проходят под блокировкой его строки.
        plan = get_plan(db, plan_id, user, edit=True, lock=True)
        apply_completion(plan, request.activity_id, completed_on, today)
        result = commit_plan_change(db, plan)

    logger.info(
        'Activity completed: plan_id=%s activity_id=%s employee_id=%s plan_status=%s',
        plan_id, request.activity_id, result.employee_id, result.status,
    )
    return result
