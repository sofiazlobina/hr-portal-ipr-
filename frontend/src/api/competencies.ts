import { apiClient } from './client'
import type { ListParams, Page } from '../types/api'
import type { Competency, CompetencyInput } from '../types/hr'

export type CompetencySort = 'id' | 'name'

interface CompetencyFilters {
  search?: string
  has_description?: 'true' | 'false'
  min_id?: string
  max_id?: string
}

export const competenciesApi = {
  async getAll(params: ListParams<CompetencySort> & CompetencyFilters, signal: AbortSignal) {
    return (await apiClient.get<Page<Competency>>('/competencies/', { params, signal })).data
  },
  async getById(id: number, signal: AbortSignal) {
    return (await apiClient.get<Competency>(`/competencies/${id}`, { signal })).data
  },
  async create(values: CompetencyInput) {
    return (await apiClient.post<Competency>('/competencies/', values)).data
  },
  async update(id: number, values: CompetencyInput) {
    return (await apiClient.put<Competency>(`/competencies/${id}`, values)).data
  },
  async patch(id: number, values: Partial<CompetencyInput>) {
    return (await apiClient.patch<Competency>(`/competencies/${id}`, values)).data
  },
  async delete(id: number) {
    await apiClient.delete(`/competencies/${id}`)
  },
}