"""Права, бизнес-правила и транзакции ИПР."""
import logging
from datetime import date, datetime, timezone
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import selectinload
from app.exceptions.custom_exceptions import BusinessLogicError, ConflictError, NotFoundError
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
    ids = [user.id]
    if user.role == 'manager':
        ids += [row[0] for row in db.query(User.id).filter(
            User.manager_id == user.id, User.is_active.is_(True)
        ).all()]
    return ids


def get_plan(db, plan_id, user, *, edit=False, lock=False):
    query = db.query(DevelopmentPlan).filter(DevelopmentPlan.id == plan_id)
    if lock:
        query = query.populate_existing().with_for_update()
    plan = loaded(query).first()
    if plan is None:
        fail('ИПР не найден', 404)
    if edit:
        if plan.employee_id != user.id:
            fail('Изменять ИПР может только его владелец', 403)
    elif plan.employee_id not in visible_employee_ids(db, user):
        fail('Нет доступа к этому ИПР', 403)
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
        fail('Дата окончания не может быть раньше даты начала')
    for goal in plan.goals:
        if not plan.start_date <= goal.deadline <= plan.end_date:
            fail('Срок каждой цели должен находиться в периоде ИПР')
        for activity in goal.activities:
            if not plan.start_date <= activity.deadline <= goal.deadline:
                fail('Срок мероприятия должен быть между началом ИПР и сроком цели')


def save(db, plan=None):
    if plan is not None:
        plan.updated_at = datetime.now(timezone.utc)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise ConflictError('Изменение конфликтует с данными в базе') from error


def submit(db, plan):
    owner = db.get(User, plan.employee_id)
    manager = db.get(User, owner.manager_id) if owner.manager_id else None
    if manager is None or not manager.is_active or manager.role != 'manager' or manager.id == owner.id:
        fail('Нужен действующий непосредственный руководитель с ролью manager')
    if not plan.goals or any(not g.activities for g in plan.goals) or not plan.competencies:
        fail('Нужны хотя бы одна цель, мероприятие у каждой цели и одна компетенция')
    validate_dates(plan)
    plan.status = 'pending'
    save(db, plan)


def decision(db, plan_id, user, status, comment):
    plan = get_plan(db, plan_id, user, lock=True)
    owner = db.get(User, plan.employee_id)
    if user.role != 'manager' or user.id == plan.employee_id or owner.manager_id != user.id:
        fail('Решение принимает непосредственный руководитель, самосогласование запрещено', 403)
    if plan.status != 'pending':
        fail('Решение возможно только для плана в статусе pending')
    plan.status = status
    plan.manager_comment = comment
    save(db, plan)
    return plan


def complete(db, plan_id, user, request):
    today = date.today()
    completed_on = request.completion_date or today
    date_error = 'Дата выполнения должна быть от начала ИПР до сегодняшнего дня'

    try:
        if completed_on > today:
            raise BusinessLogicError(date_error)

        # План блокируется до загрузки мероприятий. Все изменения одного ИПР
        # проходят последовательно и проверяются по актуальному состоянию.
        plan = get_plan(db, plan_id, user, edit=True, lock=True)
        if plan.status != 'approved':
            raise BusinessLogicError('Отмечать выполнение можно только в утверждённом плане')

        activities = [activity for goal in plan.goals for activity in goal.activities]
        activity = next((entry for entry in activities if entry.id == request.activity_id), None)
        if activity is None:
            raise NotFoundError('Пункт ИПР', request.activity_id)
        if activity.status == 'completed':
            raise BusinessLogicError('Мероприятие уже выполнено')
        if completed_on < plan.start_date:
            raise BusinessLogicError(date_error)

        activity.status = 'completed'
        activity.completion_date = completed_on
        if all(entry.status == 'completed' for entry in activities):
            plan.status = 'completed'

        plan.updated_at = datetime.now(timezone.utc)
        # Ответ фиксирует состояние этой транзакции до освобождения блокировки.
        result = DevelopmentPlanResponse.model_validate(plan)
        save(db)
    except Exception:
        db.rollback()
        raise

    logger.info(
        'Activity completed: plan_id=%s activity_id=%s employee_id=%s plan_status=%s',
        plan_id, request.activity_id, result.employee_id, result.status,
    )
    return result
