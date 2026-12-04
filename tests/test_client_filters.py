from datetime import date

from app.models import Competency, Department, DevelopmentPlan, Goal


def test_competency_filters_are_applied_before_pagination(client, db, headers):
    entries = [
        Competency(name='Python basics'),
        Competency(name='Advanced Python', description='Async tasks'),
        Competency(name='SQL', description='Joins'),
        Competency(name='Python tooling', description='Packaging'),
    ]
    db.add_all(entries)
    db.commit()

    response = client.get('/competencies/', headers=headers['employee'], params={
        'search': 'python',
        'has_description': True,
        'min_id': entries[0].id,
        'max_id': entries[2].id,
        'per_page': 1,
    })
    assert response.status_code == 200
    page = response.json()
    assert page['total'] == page['total_pages'] == 1
    assert [row['id'] for row in page['items']] == [entries[1].id]

    response = client.get('/competencies/', headers=headers['employee'], params={'has_description': False})
    assert [row['id'] for row in response.json()['items']] == [entries[0].id]
    assert client.get('/competencies/?min_id=9&max_id=8', headers=headers['employee']).status_code == 400


def test_plan_filters_combine_with_visibility_and_sorting(client, db, people, headers):
    start = date(2025, 1, 1)
    end = date(2025, 3, 1)
    entries = [
        DevelopmentPlan(employee_id=people['employee'].id, status='draft', start_date=start, end_date=end),
        DevelopmentPlan(employee_id=people['employee'].id, status='approved', start_date=start, end_date=end),
        DevelopmentPlan(employee_id=people['employee'].id, status='approved', start_date=end, end_date=end),
        DevelopmentPlan(employee_id=people['other'].id, status='approved', start_date=start, end_date=end),
    ]
    for plan in entries:
        plan.goals = [Goal(description='Python practice', deadline=end)]
    db.add_all(entries)
    db.commit()

    params = {
        'search': 'python',
        'status_filter': 'approved',
        'start_date_from': '2025-01-01',
        'start_date_to': '2025-03-01',
        'min_id': entries[0].id,
        'max_id': entries[-1].id,
        'sort_by': 'start_date',
        'sort_order': 'desc',
        'per_page': 1,
        'page': 2,
    }
    response = client.get('/development-plans/', headers=headers['employee'], params=params)
    assert response.status_code == 200
    page = response.json()
    assert page['total'] == page['total_pages'] == 2
    assert [row['id'] for row in page['items']] == [entries[1].id]
    params.update(page=1, start_date_to='2025-02-01')
    assert client.get('/development-plans/', headers=headers['employee'], params=params).json()['total'] == 1
    params.update(start_date_to='2024-12-31')
    assert client.get('/development-plans/', headers=headers['employee'], params=params).status_code == 400


def test_department_filters_are_applied_before_pagination(client, db, headers):
    entries = [
        Department(name='Quality platform'),
        Department(name='Quality Lab'),
        Department(name='Finance'),
        Department(name='Quality support'),
    ]
    db.add_all(entries)
    db.commit()
    response = client.get('/departments/', headers=headers['employee'], params={
        'search': 'quality', 'min_id': entries[0].id, 'max_id': entries[2].id,
        'sort_by': 'name', 'sort_order': 'asc', 'per_page': 1,
    })

    assert response.status_code == 200
    page = response.json()
    assert page['total'] == page['total_pages'] == 2
    assert [row['id'] for row in page['items']] == [entries[1].id]
    assert client.get('/departments/?min_id=9&max_id=8', headers=headers['employee']).status_code == 400
