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
from app.models import Activity, Department, DevelopmentPlan, Goal, User
from app.schemas.development_plan import ActivityCompleteRequest
from app.services import plans
from app.utils.security import create_access_token


@pytest.fixture
def approved_plan(test_engine):
    name = uuid4().hex
    today = date.today()
    with Session(test_engine) as db:
        department = Department(name=f'Completion {name}')
        owner = User(department=department, full_name='Test employee', role='employee',
                     email=f'{name}@example.com', password_hash='unused')
        plan = DevelopmentPlan(employee=owner, status='approved', start_date=today - timedelta(days=7),
                               end_date=today + timedelta(days=7))
        for index in range(2):
            activity = Activity(type='practice', description=f'Activity {index}', deadline=plan.end_date)
            plan.goals.append(Goal(description=f'Goal {index}', deadline=plan.end_date, activities=[activity]))
        db.add(plan)
        db.flush()
        owner_id, plan_id, department_id = owner.id, plan.id, department.id
        activity_ids = [goal.activities[0].id for goal in plan.goals]
        db.commit()

    try:
        yield owner_id, plan_id, activity_ids
    finally:
        with Session(test_engine) as db:
            db.execute(delete(DevelopmentPlan).where(DevelopmentPlan.id == plan_id))
            db.execute(delete(User).where(User.id == owner_id))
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


@pytest.mark.parametrize('same_activity', [False, True])
def test_concurrent_activity_requests(test_engine, approved_plan, caplog, same_activity):
    owner_id, plan_id, activity_ids = approved_plan
    target_ids = [activity_ids[0], activity_ids[0]] if same_activity else activity_ids
    headers = {'Authorization': 'Bearer ' + create_access_token({'sub': owner_id})}
    waiting = Barrier(2)
    caplog.set_level(logging.INFO, logger=plans.logger.name)

    def override_db():
        with Session(test_engine) as db:
            yield db

    def synchronize_at_lock(_connection, _cursor, statement, _params, _context, _many):
        if 'FOR UPDATE' in statement.upper():
            waiting.wait(timeout=10)

    def request(activity_id):
        with TestClient(app) as client:
            return client.patch(f'/development-plans/{plan_id}/complete-activity',
                                headers=headers, json={'activity_id': activity_id})

    app.dependency_overrides[get_db] = override_db
    event.listen(test_engine, 'before_cursor_execute', synchronize_at_lock)
    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            responses = list(pool.map(request, target_ids))
    finally:
        event.remove(test_engine, 'before_cursor_execute', synchronize_at_lock)
        app.dependency_overrides.pop(get_db, None)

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
