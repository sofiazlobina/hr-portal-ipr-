import { apiClient } from './client'
import type { ListParams, Page } from '../types/api'
import type { Department } from '../types/hr'

export type DepartmentSort = 'id' | 'name'

interface DepartmentFilters {
  search?: string
  min_id?: string
  max_id?: string
}

export const departmentsApi = {
  async getAll(params: ListParams<DepartmentSort> & DepartmentFilters, signal: AbortSignal) {
    return (await apiClient.get<Page<Department>>('/departments/', { params, signal })).data
  },
  async getById(id: number, signal: AbortSignal) {
    return (await apiClient.get<Department>(`/departments/${id}`, { signal })).data
  },
}