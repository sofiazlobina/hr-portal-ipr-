"""Pydantic схемы для модуля отчётов."""
from datetime import date
from typing import Optional
from pydantic import BaseModel, Field


class KPISummary(BaseModel):
    """KPI для дашборда HR."""
    total_plans: int = Field(..., description="Всего ИПР")
    draft_plans: int = Field(..., description="Черновики")
    pending_plans: int = Field(..., description="На согласовании")
    approved_plans: int = Field(..., description="Утверждённые")
    rejected_plans: int = Field(..., description="Отклонённые")
    completed_plans: int = Field(..., description="Завершённые")
    avg_progress: float = Field(..., description="Средний прогресс (%)")
    total_employees: int = Field(..., description="Сотрудников с ИПР")


class PlanByStatus(BaseModel):
    """Распределение ИПР по статусам."""
    status: str
    count: int
    percentage: float


class DepartmentStats(BaseModel):
    """Статистика по отделу."""
    department_id: int
    department_name: str
    total_plans: int
    avg_progress: float
    completed_plans: int


class TopEmployee(BaseModel):
    """Топ сотрудник по прогрессу."""
    employee_id: int
    full_name: str
    department_name: str
    total_plans: int
    avg_progress: float


class PlanReportData(BaseModel):
    """Данные для отчёта по ИПР."""
    plan_id: int
    employee_name: str
    department_name: str
    status: str
    start_date: date
    end_date: date
    progress: float
    goals_count: int
    completed_goals: int
    competencies_count: int
    manager_comment: Optional[str] = None