import { apiClient } from './client'
import type { ListParams, Page } from '../types/api'
import type {
  Activity,
  DevelopmentPlan,
  Goal,
  PlanCompetency,
  PlanPeriod,
  PlanStatus,
} from '../types/hr'

export type PlanSort = 'id' | 'status' | 'start_date' | 'created_at'

export interface PlanFilters {
  min_id?: string
  max_id?: string
  status_filter?: PlanStatus
  start_date_from?: string
  start_date_to?: string
  search?: string
}

// === Схемы для целей и мероприятий ===

export interface GoalCreate {
  description: string
  deadline: string
}

export interface GoalUpdate {
  description?: string
  deadline?: string
}

export interface ActivityCreate {
  type: 'course' | 'practice' | 'reading'
  description: string
  deadline: string
}

export interface ActivityUpdate {
  type?: 'course' | 'practice' | 'reading'
  description?: string
  deadline?: string
}

export interface PlanCompetencyCreate {
  competency_id: number
  current_level: number
  target_level: number
}

export interface PlanCompetencyUpdate {
  current_level?: number
  target_level?: number
}

export const developmentPlansApi = {
  // === Список и CRUD планов ===
  async getAll(params: ListParams<PlanSort> & PlanFilters, signal: AbortSignal) {
    return (await apiClient.get<Page<DevelopmentPlan>>('/development-plans/', { params, signal })).data
  },
  async getById(id: number, signal: AbortSignal) {
    return (await apiClient.get<DevelopmentPlan>(`/development-plans/${id}`, { signal })).data
  },
  async create(values: PlanPeriod & { employee_id: number }) {
    return (await apiClient.post<DevelopmentPlan>('/development-plans/', values)).data
  },
  async update(id: number, values: PlanPeriod) {
    return (await apiClient.put<DevelopmentPlan>(`/development-plans/${id}`, values)).data
  },
  async patch(id: number, values: Partial<PlanPeriod>) {
    return (await apiClient.patch<DevelopmentPlan>(`/development-plans/${id}`, values)).data
  },
  async delete(id: number) {
    await apiClient.delete(`/development-plans/${id}`)
  },

  // === Статистика и счётчики ===
  async getPendingCount() {
    return (await apiClient.get<{ count: number }>('/development-plans/pending-count')).data
  },
  async getStatistics() {
    return (await apiClient.get<{
      total_plans: number
      by_status: Record<string, number>
      avg_progress_percent: number
      total_activities: number
      completed_activities: number
    }>('/development-plans/statistics')).data
  },

  // === Действия с планом ===
  async submit(id: number) {
    return (await apiClient.patch<DevelopmentPlan>(`/development-plans/${id}/submit`)).data
  },
  async decide(id: number, decision: 'approve' | 'reject', comment: string) {
    return (await apiClient.patch<DevelopmentPlan>(`/development-plans/${id}/${decision}`, {
      manager_comment: comment || null,
    })).data
  },
  async returnToDraft(id: number) {
    return (await apiClient.patch<DevelopmentPlan>(`/development-plans/${id}/return`)).data
  },
  async completeActivity(planId: number, activityId: number) {
    return (await apiClient.patch<DevelopmentPlan>(`/development-plans/${planId}/complete-activity`, {
      activity_id: activityId,
    })).data
  },

  // === Цели (Goals) ===
  async getGoals(planId: number, skip = 0, limit = 20, signal?: AbortSignal) {
    return (await apiClient.get<Goal[]>(`/development-plans/${planId}/goals`, {
      params: { skip, limit },
      signal,
    })).data
  },
  async getGoal(planId: number, goalId: number, signal?: AbortSignal) {
    return (await apiClient.get<Goal>(`/development-plans/${planId}/goals/${goalId}`, { signal })).data
  },
  async createGoal(planId: number, values: GoalCreate) {
    return (await apiClient.post<Goal>(`/development-plans/${planId}/goals`, values)).data
  },
  async updateGoal(planId: number, goalId: number, values: GoalUpdate) {
    return (await apiClient.patch<Goal>(`/development-plans/${planId}/goals/${goalId}`, values)).data
  },
  async replaceGoal(planId: number, goalId: number, values: GoalCreate) {
    return (await apiClient.put<Goal>(`/development-plans/${planId}/goals/${goalId}`, values)).data
  },
  async deleteGoal(planId: number, goalId: number) {
    await apiClient.delete(`/development-plans/${planId}/goals/${goalId}`)
  },

  // === Мероприятия (Activities) ===
  async getActivities(planId: number, goalId: number, skip = 0, limit = 20, signal?: AbortSignal) {
    return (await apiClient.get<Activity[]>(`/development-plans/${planId}/goals/${goalId}/activities`, {
      params: { skip, limit },
      signal,
    })).data
  },
  async getActivity(planId: number, goalId: number, activityId: number, signal?: AbortSignal) {
    return (await apiClient.get<Activity>(
      `/development-plans/${planId}/goals/${goalId}/activities/${activityId}`,
      { signal }
    )).data
  },
  async createActivity(planId: number, goalId: number, values: ActivityCreate) {
    return (await apiClient.post<Activity>(
      `/development-plans/${planId}/goals/${goalId}/activities`,
      values
    )).data
  },
  async updateActivity(planId: number, goalId: number, activityId: number, values: ActivityUpdate) {
    return (await apiClient.patch<Activity>(
      `/development-plans/${planId}/goals/${goalId}/activities/${activityId}`,
      values
    )).data
  },
  async replaceActivity(planId: number, goalId: number, activityId: number, values: ActivityCreate) {
    return (await apiClient.put<Activity>(
      `/development-plans/${planId}/goals/${goalId}/activities/${activityId}`,
      values
    )).data
  },
  async deleteActivity(planId: number, goalId: number, activityId: number) {
    await apiClient.delete(`/development-plans/${planId}/goals/${goalId}/activities/${activityId}`)
  },

  // === Компетенции в плане (PlanCompetencies) ===
  async addCompetency(planId: number, values: PlanCompetencyCreate) {
    return (await apiClient.post<PlanCompetency>(
      `/development-plans/${planId}/competencies`,
      values
    )).data
  },
  async updateCompetency(planId: number, competencyId: number, values: PlanCompetencyUpdate) {
    return (await apiClient.patch<PlanCompetency>(
      `/development-plans/${planId}/competencies/${competencyId}`,
      values
    )).data
  },
  async deleteCompetency(planId: number, competencyId: number) {
    await apiClient.delete(`/development-plans/${planId}/competencies/${competencyId}`)
  },
}