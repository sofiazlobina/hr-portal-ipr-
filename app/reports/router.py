"""HTTP-эндпоинты модуля отчётов."""
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.utils.security import get_current_user, require_role
from app.models.user import User
from .services.dashboard_service import DashboardService
from .services.analytics_service import AnalyticsService
from .generators.csv_generator import CSVGenerator
from .generators.excel_generator import ExcelGenerator

router = APIRouter(prefix='/reports', tags=['reports'])


# === KPI для дашборда (только manager и hr) ===

@router.get('/dashboard/kpi', summary='KPI для дашборда')
def get_kpi_summary(
    period: str = Query('month', pattern='^(week|month|year)$'),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role('manager', 'hr'))
):
    service = DashboardService(db)
    return service.get_kpi_summary(period)


@router.get('/dashboard/top-employees', summary='Топ сотрудников по прогрессу')
def get_top_employees(
    limit: int = Query(5, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role('manager', 'hr'))
):
    service = DashboardService(db)
    return service.get_top_employees(limit)


# === Аналитика по отделам (только manager и hr) ===

@router.get('/analytics/by-department', summary='Статистика по отделам')
def stats_by_department(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role('manager', 'hr'))
):
    service = AnalyticsService(db)
    return service.stats_by_department()


@router.get('/analytics/by-department/csv', summary='Экспорт статистики по отделам в CSV')
def export_department_stats_csv(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role('manager', 'hr'))
):
    service = AnalyticsService(db)
    data = service.stats_by_department()
    headers = ['department_id', 'department_name', 'total_plans', 'avg_progress', 'completed_plans']
    csv_file = CSVGenerator.generate(data, headers)
    return StreamingResponse(
        iter([csv_file.getvalue()]),
        media_type='text/csv; charset=utf-8',
        headers={
            'Content-Disposition': 'attachment; filename=department_stats.csv',
            'Content-Type': 'text/csv; charset=utf-8'
        }
    )


@router.get('/analytics/by-department/excel', summary='Экспорт статистики по отделам в Excel')
def export_department_stats_excel(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role('manager', 'hr'))
):
    service = AnalyticsService(db)
    data = service.stats_by_department()
    headers = ['department_id', 'department_name', 'total_plans', 'avg_progress', 'completed_plans']
    excel_file = ExcelGenerator.generate(data, headers, sheet_name='По отделам')
    return StreamingResponse(
        iter([excel_file.getvalue()]),
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        headers={'Content-Disposition': 'attachment; filename=department_stats.xlsx'}
    )


# === Аналитика по компетенциям (только manager и hr) ===

@router.get('/analytics/competency-usage', summary='Использование компетенций')
def competency_usage(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role('manager', 'hr'))
):
    service = AnalyticsService(db)
    return service.competency_usage()


@router.get('/analytics/competency-usage/csv', summary='Экспорт компетенций в CSV')
def export_competency_usage_csv(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role('manager', 'hr'))
):
    service = AnalyticsService(db)
    data = service.competency_usage()
    headers = ['competency_id', 'competency_name', 'usage_count', 'avg_target_level']
    csv_file = CSVGenerator.generate(data, headers)
    return StreamingResponse(
        iter([csv_file.getvalue()]),
        media_type='text/csv; charset=utf-8',
        headers={
            'Content-Disposition': 'attachment; filename=competency_usage.csv',
            'Content-Type': 'text/csv; charset=utf-8'
        }
    )


@router.get('/analytics/competency-usage/excel', summary='Экспорт компетенций в Excel')
def export_competency_usage_excel(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role('manager', 'hr'))
):
    service = AnalyticsService(db)
    data = service.competency_usage()
    headers = ['competency_id', 'competency_name', 'usage_count', 'avg_target_level']
    excel_file = ExcelGenerator.generate(data, headers, sheet_name='Компетенции')
    return StreamingResponse(
        iter([excel_file.getvalue()]),
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        headers={'Content-Disposition': 'attachment; filename=competency_usage.xlsx'}
    )