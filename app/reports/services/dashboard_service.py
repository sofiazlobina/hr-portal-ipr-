"""Сервис для KPI-метрик дашборда."""
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload
from app.models.development_plan import DevelopmentPlan
from app.models.user import User
from app.models.department import Department
from app.models.goal import Goal
from app.models.activity import Activity


class DashboardService:
    def __init__(self, db: Session):
        self.db = db

    def get_kpi_summary(self, period: str = 'month') -> dict:
        """Получить общую статистику по ИПР."""
        # Всего ИПР
        total_plans = self.db.query(func.count(DevelopmentPlan.id)).scalar() or 0

        # По статусам
        status_counts = dict(
            self.db.query(
                DevelopmentPlan.status,
                func.count(DevelopmentPlan.id)
            ).group_by(DevelopmentPlan.status).all()
        )

        # Средний прогресс — считаем в Python, т.к. progress это @property
        plans = self.db.query(DevelopmentPlan).options(
            joinedload(DevelopmentPlan.goals).joinedload(Goal.activities)
        ).all()

        if plans:
            avg_progress = sum(p.progress for p in plans) / len(plans)
        else:
            avg_progress = 0.0

        # Уникальных сотрудников с ИПР
        total_employees = self.db.query(
            func.count(func.distinct(DevelopmentPlan.employee_id))
        ).scalar() or 0

        return {
            'total_plans': total_plans,
            'draft_plans': status_counts.get('draft', 0),
            'pending_plans': status_counts.get('pending', 0),
            'approved_plans': status_counts.get('approved', 0),
            'rejected_plans': status_counts.get('rejected', 0),
            'completed_plans': status_counts.get('completed', 0),
            'avg_progress': round(avg_progress, 2),
            'total_employees': total_employees,
            'period': period,
        }

    def get_plans_by_status(self) -> list:
        """Распределение ИПР по статусам с процентами."""
        total = self.db.query(func.count(DevelopmentPlan.id)).scalar() or 1

        results = self.db.query(
            DevelopmentPlan.status,
            func.count(DevelopmentPlan.id).label('count')
        ).group_by(DevelopmentPlan.status).all()

        return [
            {
                'status': status,
                'count': count,
                'percentage': round((count / total) * 100, 2)
            }
            for status, count in results
        ]

    def get_top_employees(self, limit: int = 5) -> list:
        """Топ-N сотрудников по среднему прогрессу."""
        # Загружаем все планы с целями/мероприятиями и сотрудниками
        plans = self.db.query(DevelopmentPlan).options(
            joinedload(DevelopmentPlan.employee).joinedload(User.department),
            joinedload(DevelopmentPlan.goals).joinedload(Goal.activities)
        ).all()

        # Группируем по сотруднику
        employee_stats = {}
        for plan in plans:
            emp_id = plan.employee_id
            if emp_id not in employee_stats:
                employee_stats[emp_id] = {
                    'employee_id': emp_id,
                    'full_name': plan.employee.full_name if plan.employee else f'#{emp_id}',
                    'department_name': (
                        plan.employee.department.name
                        if plan.employee and plan.employee.department
                        else '—'
                    ),
                    'total_plans': 0,
                    'progresses': [],
                }
            employee_stats[emp_id]['total_plans'] += 1
            employee_stats[emp_id]['progresses'].append(plan.progress)

        # Считаем средний прогресс
        result = []
        for emp in employee_stats.values():
            progresses = emp['progresses']
            emp['avg_progress'] = round(sum(progresses) / len(progresses), 2)
            del emp['progresses']
            result.append(emp)

        # Сортируем по убыванию прогресса
        result.sort(key=lambda x: x['avg_progress'], reverse=True)
        return result[:limit]