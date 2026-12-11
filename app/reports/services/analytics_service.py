"""Аналитические отчёты."""
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload
from app.models.development_plan import DevelopmentPlan
from app.models.user import User
from app.models.department import Department
from app.models.goal import Goal
from app.models.activity import Activity
from app.models.competency import Competency
from app.models.plan_competency import PlanCompetency


class AnalyticsService:
    def __init__(self, db: Session):
        self.db = db

    def stats_by_department(self) -> list:
        """Статистика по отделам."""
        # Загружаем планы с сотрудниками
        plans = self.db.query(DevelopmentPlan).options(
            joinedload(DevelopmentPlan.employee).joinedload(User.department),
            joinedload(DevelopmentPlan.goals).joinedload(Goal.activities)
        ).all()

        # Группируем по отделу в Python
        dept_stats = {}
        for plan in plans:
            if not plan.employee or not plan.employee.department:
                continue
            dept_id = plan.employee.department.id
            dept_name = plan.employee.department.name

            if dept_id not in dept_stats:
                dept_stats[dept_id] = {
                    'department_id': dept_id,
                    'department_name': dept_name,
                    'total_plans': 0,
                    'progresses': [],
                    'completed_plans': 0,
                }

            dept_stats[dept_id]['total_plans'] += 1
            dept_stats[dept_id]['progresses'].append(plan.progress)
            if plan.status == 'completed':
                dept_stats[dept_id]['completed_plans'] += 1

        # Формируем результат
        result = []
        for dept in dept_stats.values():
            progresses = dept['progresses']
            result.append({
                'department_id': dept['department_id'],
                'department_name': dept['department_name'],
                'total_plans': dept['total_plans'],
                'avg_progress': round(sum(progresses) / len(progresses), 2) if progresses else 0.0,
                'completed_plans': dept['completed_plans'],
            })

        # Сортировка по количеству планов (убывание)
        result.sort(key=lambda x: x['total_plans'], reverse=True)
        return result

    def competency_usage(self) -> list:
        """Использование компетенций в ИПР."""
        results = self.db.query(
            Competency.id.label('competency_id'),
            Competency.name.label('competency_name'),
            func.count(PlanCompetency.competency_id).label('usage_count'),
            func.avg(PlanCompetency.target_level).label('avg_target_level')
        ).join(
            PlanCompetency, Competency.id == PlanCompetency.competency_id
        ).group_by(
            Competency.id,
            Competency.name
        ).order_by(
            func.count(PlanCompetency.competency_id).desc()
        ).all()

        return [
            {
                'competency_id': r.competency_id,
                'competency_name': r.competency_name,
                'usage_count': r.usage_count,
                'avg_target_level': round(float(r.avg_target_level or 0), 2)
            }
            for r in results
        ]