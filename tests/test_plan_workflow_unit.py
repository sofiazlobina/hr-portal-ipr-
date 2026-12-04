from datetime import date, datetime, timezone
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from sqlalchemy.orm import Session

from app.exceptions.custom_exceptions import BusinessLogicError, ForbiddenError
from app.models import Activity, DevelopmentPlan, Goal, PlanCompetency, User
from app.schemas.development_plan import ActivityCompleteRequest
from app.services import plans


START = date(2026, 1, 1)
END = date(2026, 3, 1)


@pytest.fixture
def draft():
    now = datetime.now(timezone.utc)
    plan = DevelopmentPlan(
        id=11, employee_id=1, status='draft', start_date=START, end_date=END, created_at=now, updated_at=now,
    )
    plan.goals = [Goal(
        id=21, plan_id=plan.id, description='Goal', deadline=END, activities=[
            Activity(id=31, goal_id=21, description='Exercise', type='practice', deadline=END, status='planned'),
        ],
    )]
    plan.competencies = [PlanCompetency(plan_id=plan.id, competency_id=5, current_level=2, target_level=3)]
    return plan


def test_submission_checks_requirements_before_changing_status(draft):
    manager = SimpleNamespace(id=2, role='manager', is_active=False)
    with pytest.raises(BusinessLogicError, match='действующий непосредственный руководитель'):
        plans.apply_submission(draft, manager)
    manager.is_active = True

    draft.goals[0].deadline = date(2026, 3, 2)
    with pytest.raises(BusinessLogicError, match='Срок каждой цели'):
        plans.apply_submission(draft, manager)
    assert draft.status == 'draft'


def test_submission_rejects_empty_activity_list(draft):
    draft.goals[0].activities.clear()
    manager = SimpleNamespace(id=2, role='manager', is_active=True)
    with pytest.raises(BusinessLogicError, match='хотя бы одна цель'):
        plans.apply_submission(draft, manager)
    assert draft.status == 'draft'


def test_decision_checks_manager_and_rejection_comment(draft):
    draft.status = 'pending'
    reviewer = SimpleNamespace(id=2, role='manager')
    with pytest.raises(ForbiddenError):
        plans.apply_decision(draft, reviewer, 3, 'approved', None)
    with pytest.raises(BusinessLogicError, match='нужен комментарий'):
        plans.apply_decision(draft, reviewer, 2, 'rejected', '  ')
    assert draft.status == 'pending'
    assert draft.manager_comment is None


def test_completion_checks_date_before_changing_activity(draft):
    draft.status = 'approved'
    with pytest.raises(BusinessLogicError, match='Дата выполнения'):
        plans.apply_completion(draft, 31, START, date(2025, 12, 31))
    assert draft.goals[0].activities[0].status == 'planned'
    assert draft.progress == 0


@pytest.fixture(params=[
    ('submit', 'draft', 'pending'),
    ('approve', 'pending', 'approved'),
    ('reject', 'pending', 'rejected'),
    ('complete', 'approved', 'completed'),
])
def transition(request, draft, monkeypatch):
    action, initial_status, expected_status = request.param
    owner = User(id=1, role='employee', manager_id=2, is_active=True)
    manager = User(id=2, role='manager', is_active=True)
    draft.status = initial_status
    db = Mock(spec=Session)
    db.get.side_effect = lambda _model, user_id: {owner.id: owner, manager.id: manager}[user_id]
    load = Mock(return_value=draft)
    monkeypatch.setattr(plans, 'get_plan', load)

    def run():
        if action == 'submit':
            return plans.submit(db, draft.id, owner)
        if action == 'complete':
            return plans.complete(db, draft.id, owner, ActivityCompleteRequest(activity_id=31, completion_date=START))
        status = 'approved' if action == 'approve' else 'rejected'
        return plans.decision(db, draft.id, manager, status, 'Проверено')

    return db, load, run, expected_status


def test_workflow_commits_before_logging(transition, monkeypatch):
    db, load, run, expected_status = transition
    order = Mock()
    order.attach_mock(db.commit, 'commit')
    log = Mock()
    order.attach_mock(log, 'log')
    monkeypatch.setattr(plans.logger, 'info', log)

    result = run()

    assert result.status == expected_status
    assert load.call_args.kwargs['lock'] is True
    assert [call[0] for call in order.mock_calls] == ['commit', 'log']
    db.rollback.assert_not_called()


def test_workflow_rolls_back_on_failed_commit(transition, monkeypatch):
    db, _, run, _ = transition
    db.commit.side_effect = RuntimeError('simulated commit failure')
    log = Mock()
    monkeypatch.setattr(plans.logger, 'info', log)

    with pytest.raises(RuntimeError, match='simulated commit failure'):
        run()

    db.rollback.assert_called_once()
    log.assert_not_called()
