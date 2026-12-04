from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
import logging
from threading import Barrier
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, event
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.exceptions.custom_exceptions import BusinessLogicError, ConflictError
from app.main import app
from app.models import Activity, Competency, Department, DevelopmentPlan, Goal, PlanCompetency, User
from app.schemas.development_plan import ActivityCompleteRequest
from app.services import plans
from app.utils.security import create_access_token


@pytest.fixture
def approved_plan(test_engine):
    name = uuid4().hex
    today = date.today()
    with Session(test_engine) as db:
        department = Department(name=f'Completion {name}')
        manager = User(department=department, full_name='Test manager', role='manager',
                       email=f'manager-{name}@example.com', password_hash='unused')
        owner = User(department=department, manager=manager, full_name='Test employee', role='employee',
                     email=f'{name}@example.com', password_hash='unused')
        plan = DevelopmentPlan(employee=owner, status='approved', start_date=today - timedelta(days=7),
                               end_date=today + timedelta(days=7))
        for index in range(2):
            activity = Activity(type='practice', description=f'Activity {index}', deadline=plan.end_date)
            plan.goals.append(Goal(description=f'Goal {index}', deadline=plan.end_date, activities=[activity]))
        competency = Competency(name=f'Workflow {name}')
        plan.competencies.append(PlanCompetency(competency=competency, current_level=1, target_level=2))
        db.add(plan)
        db.flush()
        owner_id, plan_id, department_id = owner.id, plan.id, department.id
        manager_id, competency_id = manager.id, competency.id
        activity_ids = [goal.activities[0].id for goal in plan.goals]
        db.commit()

    try:
        yield owner_id, plan_id, activity_ids
    finally:
        with Session(test_engine) as db:
            db.execute(delete(DevelopmentPlan).where(DevelopmentPlan.id == plan_id))
            db.execute(delete(User).where(User.id.in_((owner_id, manager_id))))
            db.execute(delete(Competency).where(Competency.id == competency_id))
            db.execute(delete(Department).where(Department.id == department_id))
            db.commit()


def test_completion_logs_only_after_data_is_committed(test_engine, approved_plan, monkeypatch):
    owner_id, plan_id, activity_ids = approved_plan
    activity_id = activity_ids[0]
    observed = []

    def audit(_message, *_args):
        with Session(test_engine) as reader:
            plan = reader.get(DevelopmentPlan, plan_id)
            activity = reader.get(Activity, activity_id)
            observed.append((activity.status, plan.status, plan.progress, activity.goal.is_completed))

    monkeypatch.setattr(plans.logger, 'info', audit)
    with Session(test_engine) as db:
        request = ActivityCompleteRequest(activity_id=activity_id)
        result = plans.complete(db, plan_id, db.get(User, owner_id), request)
        assert result.progress == 50
    assert observed == [('completed', 'approved', 50, True)]


def test_completion_rejects_a_date_before_the_plan(test_engine, approved_plan, caplog):
    owner_id, plan_id, activity_ids = approved_plan
    caplog.set_level(logging.INFO, logger=plans.logger.name)
    with Session(test_engine) as db:
        start = db.get(DevelopmentPlan, plan_id).start_date
        request = ActivityCompleteRequest(activity_id=activity_ids[0], completion_date=start - timedelta(days=1))
        with pytest.raises(BusinessLogicError, match='Дата выполнения'):
            plans.complete(db, plan_id, db.get(User, owner_id), request)
        assert not db.in_transaction()

    with Session(test_engine) as reader:
        assert reader.get(Activity, activity_ids[0]).status == 'planned'
        assert reader.get(DevelopmentPlan, plan_id).progress == 0
    assert not any(record.name == plans.logger.name for record in caplog.records)


def test_completion_rolls_back_flushed_changes_and_skips_the_log(test_engine, approved_plan, caplog):
    owner_id, plan_id, activity_ids = approved_plan
    caplog.set_level(logging.INFO, logger=plans.logger.name)
    with Session(test_engine) as db:
        first = db.get(Activity, activity_ids[0])
        first.status, first.completion_date = 'completed', date.today()
        db.commit()

        def fail_commit(session):
            session.flush()
            assert session.get(Activity, activity_ids[1]).status == 'completed'
            assert session.get(DevelopmentPlan, plan_id).status == 'completed'
            raise IntegrityError('simulated commit failure', None, RuntimeError())

        event.listen(db, 'before_commit', fail_commit, once=True)
        request = ActivityCompleteRequest(activity_id=activity_ids[1])
        with pytest.raises(ConflictError):
            plans.complete(db, plan_id, db.get(User, owner_id), request)
        assert not db.in_transaction()

    with Session(test_engine) as reader:
        second = reader.get(Activity, activity_ids[1])
        assert second.status == 'planned' and second.completion_date is None
        plan = reader.get(DevelopmentPlan, plan_id)
        assert plan.status == 'approved' and plan.progress == 50
    assert not any(record.name == plans.logger.name for record in caplog.records)


def send_parallel_requests(test_engine, commands):
    waiting = Barrier(2)

    def override_db():
        with Session(test_engine) as db:
            yield db

    def synchronize_at_lock(_connection, _cursor, statement, _params, _context, _many):
        if 'FOR UPDATE' in statement.upper():
            waiting.wait(timeout=10)

    def request(command):
        url, user_id, payload = command
        headers = {'Authorization': 'Bearer ' + create_access_token({'sub': user_id})}
        with TestClient(app) as client:
            return client.patch(url, headers=headers, json=payload)

    app.dependency_overrides[get_db] = override_db
    event.listen(test_engine, 'before_cursor_execute', synchronize_at_lock)
    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            return list(pool.map(request, commands))
    finally:
        event.remove(test_engine, 'before_cursor_execute', synchronize_at_lock)
        app.dependency_overrides.pop(get_db, None)


@pytest.mark.parametrize('same_activity', [False, True])
def test_concurrent_activity_requests(test_engine, approved_plan, caplog, same_activity):
    owner_id, plan_id, activity_ids = approved_plan
    target_ids = [activity_ids[0], activity_ids[0]] if same_activity else activity_ids
    url = f'/development-plans/{plan_id}/complete-activity'
    caplog.set_level(logging.INFO, logger=plans.logger.name)
    responses = send_parallel_requests(test_engine, [
        (url, owner_id, {'activity_id': activity_id}) for activity_id in target_ids
    ])

    assert sorted(response.status_code for response in responses) == ([200, 400] if same_activity else [200, 200])
    if same_activity:
        rejected = next(response for response in responses if response.status_code == 400)
        assert rejected.json()['error_code'] == 'BUSINESS_LOGIC_ERROR'
        accepted = next(response.json() for response in responses if response.status_code == 200)
        assert (accepted['status'], accepted['progress']) == ('approved', 50)
    else:
        snapshots = [response.json() for response in responses]
        assert sorted((row['status'], row['progress']) for row in snapshots) == [('approved', 50), ('completed', 100)]

    with Session(test_engine) as db:
        plan = db.get(DevelopmentPlan, plan_id)
        assert plan.status == ('approved' if same_activity else 'completed')
        assert plan.progress == (50 if same_activity else 100)
        assert db.get(Activity, activity_ids[0]).status == 'completed'
        assert db.get(Activity, activity_ids[1]).status == ('planned' if same_activity else 'completed')
    records = [record for record in caplog.records if record.name == plans.logger.name]
    assert len(records) == (1 if same_activity else 2)


@pytest.mark.parametrize('review', [False, True])
def test_concurrent_status_transitions(test_engine, approved_plan, caplog, review):
    owner_id, plan_id, _ = approved_plan
    with Session(test_engine) as db:
        plan = db.get(DevelopmentPlan, plan_id)
        plan.status = 'pending' if review else 'draft'
        manager_id = db.get(User, owner_id).manager_id
        db.commit()

    url = f'/development-plans/{plan_id}'
    commands = [
        (url + '/approve', manager_id, {'manager_comment': 'Approved'}),
        (url + '/reject', manager_id, {'manager_comment': 'Needs revision'}),
    ] if review else [(url + '/submit', owner_id, None)] * 2
    caplog.set_level(logging.INFO, logger=plans.logger.name)

    responses = send_parallel_requests(test_engine, commands)

    assert sorted(response.status_code for response in responses) == [200, 400]
    result = next(response.json() for response in responses if response.status_code == 200)
    rejected = next(response.json() for response in responses if response.status_code == 400)
    assert rejected['error_code'] == 'BUSINESS_LOGIC_ERROR'
    assert result['status'] in ({'approved', 'rejected'} if review else {'pending'})
    with Session(test_engine) as db:
        plan = db.get(DevelopmentPlan, plan_id)
        assert (plan.status, plan.manager_comment) == (result['status'], result['manager_comment'])
    messages = [record.getMessage() for record in caplog.records if record.name == plans.logger.name]
    assert len(messages) == 1
    assert messages[0].startswith('Plan reviewed' if review else 'Plan submitted')


@pytest.mark.parametrize('review', [False, True])
def test_status_transition_rolls_back_flushed_changes(test_engine, approved_plan, caplog, review):
    owner_id, plan_id, _ = approved_plan
    initial_status = 'pending' if review else 'draft'
    caplog.set_level(logging.INFO, logger=plans.logger.name)
    with Session(test_engine) as db:
        db.get(DevelopmentPlan, plan_id).status = initial_status
        db.commit()
        owner = db.get(User, owner_id)
        manager = db.get(User, owner.manager_id)

        def reject_commit(session):
            session.flush()
            plan = session.get(DevelopmentPlan, plan_id)
            assert plan.status == ('rejected' if review else 'pending')
            raise IntegrityError('simulated commit failure', None, RuntimeError())

        event.listen(db, 'before_commit', reject_commit, once=True)
        with pytest.raises(ConflictError):
            if review:
                plans.decision(db, plan_id, manager, 'rejected', 'Needs revision')
            else:
                plans.submit(db, plan_id, owner)

    with Session(test_engine) as db:
        plan = db.get(DevelopmentPlan, plan_id)
        assert plan.status == initial_status and plan.manager_comment is None
    assert not any(record.name == plans.logger.name for record in caplog.records)
