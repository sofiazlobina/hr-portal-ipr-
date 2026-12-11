import { apiClient } from './client'

// === Интерфейсы (должны совпадать с ответами бэкенда) ===

export interface KPISummary {
  total_plans: number
  draft_plans: number
  pending_plans: number
  approved_plans: number
  rejected_plans: number
  completed_plans: number
  avg_progress: number
  total_employees: number
  period: string
}

export interface TopEmployee {
  employee_id: number
  full_name: string
  department_name: string
  total_plans: number
  avg_progress: number
}

export interface DepartmentStats {
  department_id: number
  department_name: string
  total_plans: number
  avg_progress: number
  completed_plans: number
}

export interface CompetencyUsage {
  competency_id: number
  competency_name: string
  usage_count: number
  avg_target_level: number
}

// === API Клиент ===

export const reportsApi = {
  // === Дашборд ===
  async getKPI(period: string = 'month') {
    return (await apiClient.get<KPISummary>('/reports/dashboard/kpi', { params: { period } })).data
  },
  async getTopEmployees(limit: number = 5) {
    return (await apiClient.get<TopEmployee[]>('/reports/dashboard/top-employees', { params: { limit } })).data
  },

  // === Аналитика по отделам ===
  async getDepartmentStats() {
    return (await apiClient.get<DepartmentStats[]>('/reports/analytics/by-department')).data
  },
  async exportDepartmentStatsCSV() {
    // ВАЖНО: responseType: 'blob' для скачивания файлов
    return (await apiClient.get('/reports/analytics/by-department/csv', { responseType: 'blob' })).data
  },
  async exportDepartmentStatsExcel() {
    return (await apiClient.get('/reports/analytics/by-department/excel', { responseType: 'blob' })).data
  },

  // === Аналитика по компетенциям ===
  async getCompetencyUsage() {
    return (await apiClient.get<CompetencyUsage[]>('/reports/analytics/competency-usage')).data
  },
  async exportCompetencyUsageCSV() {
    return (await apiClient.get('/reports/analytics/competency-usage/csv', { responseType: 'blob' })).data
  },
  async exportCompetencyUsageExcel() {
    return (await apiClient.get('/reports/analytics/competency-usage/excel', { responseType: 'blob' })).data
  },
}