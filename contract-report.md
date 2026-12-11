# Contract report: backend endpoints vs frontend coverage

## 1. Backend endpoints (openapi.json)
- POST /auth/login — Login
- GET /auth/me — ÐÐ¾Ð»ÑÑÐ¸ÑÑ ÑÐµÐºÑÑÐµÐ³Ð¾ Ð¿Ð¾Ð»ÑÐ·Ð¾Ð²Ð°ÑÐµÐ»Ñ
- GET /departments/ — ÐÐ¾Ð»ÑÑÐ¸ÑÑ ÑÐ¿Ð¸ÑÐ¾Ðº Ð¾ÑÐ´ÐµÐ»Ð¾Ð² Ñ ÑÐ¸Ð»ÑÑÑÐ°ÑÐ¸ÐµÐ¹, ÑÐ¾ÑÑÐ¸ÑÐ¾Ð²ÐºÐ¾Ð¹ Ð¸ Ð¿Ð°Ð³Ð¸Ð½Ð°ÑÐ¸ÐµÐ¹
- GET /departments/{department_id} — ÐÐ¾Ð»ÑÑÐ¸ÑÑ Ð¾ÑÐ´ÐµÐ» Ð¿Ð¾ ID
- GET /competencies/ — Ð¡Ð¿Ð¸ÑÐ¾Ðº ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ð¹ Ñ Ð¿Ð°Ð³Ð¸Ð½Ð°ÑÐ¸ÐµÐ¹, ÑÐ¾ÑÑÐ¸ÑÐ¾Ð²ÐºÐ¾Ð¹ Ð¸ Ð¿Ð¾Ð¸ÑÐºÐ¾Ð¼
- POST /competencies/ — Ð¡Ð¾Ð·Ð´Ð°ÑÑ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ñ (HR)
- GET /competencies/{competency_id} — ÐÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ñ Ð¿Ð¾ ID
- PUT /competencies/{competency_id} — ÐÐ°Ð¼ÐµÐ½Ð¸ÑÑ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ñ (HR)
- PATCH /competencies/{competency_id} — ÐÐ·Ð¼ÐµÐ½Ð¸ÑÑ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ñ (HR)
- DELETE /competencies/{competency_id} — Ð£Ð´Ð°Ð»Ð¸ÑÑ Ð½ÐµÐ¸ÑÐ¿Ð¾Ð»ÑÐ·ÑÐµÐ¼ÑÑ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ñ (HR)
- GET /development-plans/ — Ð¡Ð²Ð¾Ð¸ ÐÐÐ  Ð¸ ÐÐÐ  Ð¿ÑÑÐ¼ÑÑ Ð¿Ð¾Ð´ÑÐ¸Ð½ÑÐ½Ð½ÑÑ Ñ ÑÐ¸Ð»ÑÑÑÐ°ÑÐ¸ÐµÐ¹, Ð¿Ð¾Ð¸ÑÐºÐ¾Ð¼ Ð¸ ÑÐ¾ÑÑÐ¸ÑÐ¾Ð²ÐºÐ¾Ð¹
- POST /development-plans/ — Ð¡Ð¾Ð·Ð´Ð°ÑÑ ÑÐ²Ð¾Ð¹ ÑÐµÑÐ½Ð¾Ð²Ð¸Ðº ÐÐÐ 
- GET /development-plans/pending-count — ÐÐ¾Ð»Ð¸ÑÐµÑÑÐ²Ð¾ ÐÐÐ  Ð½Ð° ÑÐ¾Ð³Ð»Ð°ÑÐ¾Ð²Ð°Ð½Ð¸Ðµ
- GET /development-plans/statistics — ÐÐ±ÑÐ°Ñ ÑÑÐ°ÑÐ¸ÑÑÐ¸ÐºÐ° Ð¿Ð¾ ÐÐÐ 
- GET /development-plans/reports/top-employees — Ð¢Ð¾Ð¿-5 ÑÐ¾ÑÑÑÐ´Ð½Ð¸ÐºÐ¾Ð² Ð¿Ð¾ Ð¿ÑÐ¾Ð³ÑÐµÑÑÑ Ð²ÑÐ¿Ð¾Ð»Ð½ÐµÐ½Ð¸Ñ ÐÐÐ 
- GET /development-plans/{plan_id} — ÐÑÐºÑÑÑÑ ÐÐÐ  Ñ ÑÐ¾Ð´ÐµÑÐ¶Ð¸Ð¼ÑÐ¼ Ð¸ Ð¿ÑÐ¾Ð³ÑÐµÑÑÐ¾Ð¼
- PATCH /development-plans/{plan_id} — ÐÐ·Ð¼ÐµÐ½Ð¸ÑÑ Ð¿ÐµÑÐ¸Ð¾Ð´ ÑÐ²Ð¾ÐµÐ³Ð¾ ÑÐµÑÐ½Ð¾Ð²Ð¸ÐºÐ°
- PUT /development-plans/{plan_id} — ÐÐ°Ð¼ÐµÐ½Ð¸ÑÑ Ð¿ÐµÑÐ¸Ð¾Ð´ ÑÐ²Ð¾ÐµÐ³Ð¾ ÑÐµÑÐ½Ð¾Ð²Ð¸ÐºÐ°
- DELETE /development-plans/{plan_id} — Ð£Ð´Ð°Ð»Ð¸ÑÑ ÑÐ²Ð¾Ð¹ ÑÐµÑÐ½Ð¾Ð²Ð¸Ðº Ð²Ð¼ÐµÑÑÐµ Ñ ÑÐ¾Ð´ÐµÑÐ¶Ð¸Ð¼ÑÐ¼
- GET /development-plans/{plan_id}/goals — Ð¡Ð¿Ð¸ÑÐ¾Ðº ÑÐµÐ»ÐµÐ¹ ÐÐÐ 
- POST /development-plans/{plan_id}/goals — ÐÐ¾Ð±Ð°Ð²Ð¸ÑÑ ÑÐµÐ»Ñ
- GET /development-plans/{plan_id}/goals/{goal_id} — ÐÑÐºÑÑÑÑ ÑÐµÐ»Ñ
- PATCH /development-plans/{plan_id}/goals/{goal_id} — ÐÐ·Ð¼ÐµÐ½Ð¸ÑÑ ÑÐµÐ»Ñ
- PUT /development-plans/{plan_id}/goals/{goal_id} — ÐÐ°Ð¼ÐµÐ½Ð¸ÑÑ ÑÐµÐ»Ñ
- DELETE /development-plans/{plan_id}/goals/{goal_id} — Ð£Ð´Ð°Ð»Ð¸ÑÑ ÑÐµÐ»Ñ Ñ Ð¼ÐµÑÐ¾Ð¿ÑÐ¸ÑÑÐ¸ÑÐ¼Ð¸
- GET /development-plans/{plan_id}/goals/{goal_id}/activities — Ð¡Ð¿Ð¸ÑÐ¾Ðº Ð¼ÐµÑÐ¾Ð¿ÑÐ¸ÑÑÐ¸Ð¹
- POST /development-plans/{plan_id}/goals/{goal_id}/activities — ÐÐ¾Ð±Ð°Ð²Ð¸ÑÑ Ð¼ÐµÑÐ¾Ð¿ÑÐ¸ÑÑÐ¸Ðµ
- GET /development-plans/{plan_id}/goals/{goal_id}/activities/{activity_id} — ÐÑÐºÑÑÑÑ Ð¼ÐµÑÐ¾Ð¿ÑÐ¸ÑÑÐ¸Ðµ
- PATCH /development-plans/{plan_id}/goals/{goal_id}/activities/{activity_id} — ÐÐ·Ð¼ÐµÐ½Ð¸ÑÑ Ð¼ÐµÑÐ¾Ð¿ÑÐ¸ÑÑÐ¸Ðµ
- PUT /development-plans/{plan_id}/goals/{goal_id}/activities/{activity_id} — ÐÐ°Ð¼ÐµÐ½Ð¸ÑÑ Ð¼ÐµÑÐ¾Ð¿ÑÐ¸ÑÑÐ¸Ðµ
- DELETE /development-plans/{plan_id}/goals/{goal_id}/activities/{activity_id} — Ð£Ð´Ð°Ð»Ð¸ÑÑ Ð¼ÐµÑÐ¾Ð¿ÑÐ¸ÑÑÐ¸Ðµ
- POST /development-plans/{plan_id}/competencies — ÐÐ¾Ð±Ð°Ð²Ð¸ÑÑ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ñ Ð¸ ÑÑÐ¾Ð²Ð½Ð¸ Ð² ÐÐÐ 
- PATCH /development-plans/{plan_id}/competencies/{competency_id} — ÐÐ·Ð¼ÐµÐ½Ð¸ÑÑ ÑÑÐ¾Ð²Ð½Ð¸ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ð¸ Ð² ÑÐµÑÐ½Ð¾Ð²Ð¸ÐºÐµ
- DELETE /development-plans/{plan_id}/competencies/{competency_id} — Ð£Ð´Ð°Ð»Ð¸ÑÑ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ñ Ð¸Ð· ÑÐµÑÐ½Ð¾Ð²Ð¸ÐºÐ°
- PATCH /development-plans/{plan_id}/submit — ÐÑÐ¿ÑÐ°Ð²Ð¸ÑÑ Ð·Ð°Ð¿Ð¾Ð»Ð½ÐµÐ½Ð½ÑÐ¹ ÑÐµÑÐ½Ð¾Ð²Ð¸Ðº ÑÑÐºÐ¾Ð²Ð¾Ð´Ð¸ÑÐµÐ»Ñ
- PATCH /development-plans/{plan_id}/approve — Ð£ÑÐ²ÐµÑÐ´Ð¸ÑÑ ÐÐÐ  Ð¿ÑÑÐ¼Ð¾Ð³Ð¾ Ð¿Ð¾Ð´ÑÐ¸Ð½ÑÐ½Ð½Ð¾Ð³Ð¾
- PATCH /development-plans/{plan_id}/reject — ÐÑÐºÐ»Ð¾Ð½Ð¸ÑÑ ÐÐÐ  Ñ ÐºÐ¾Ð¼Ð¼ÐµÐ½ÑÐ°ÑÐ¸ÐµÐ¼
- PATCH /development-plans/{plan_id}/return — ÐÐµÑÐ½ÑÑÑ ÑÐ²Ð¾Ð¹ Ð¾ÑÐºÐ»Ð¾Ð½ÑÐ½Ð½ÑÐ¹ ÐÐÐ  Ð² ÑÐµÑÐ½Ð¾Ð²Ð¸Ðº
- PATCH /development-plans/{plan_id}/complete-activity — ÐÑÐ¼ÐµÑÐ¸ÑÑ Ð²ÑÐ¿Ð¾Ð»Ð½ÐµÐ½Ð¸Ðµ Ð¸ Ð¿ÐµÑÐµÑÑÐ¸ÑÐ°ÑÑ Ð¿ÑÐ¾Ð³ÑÐµÑÑ
- GET /reports/dashboard/kpi — KPI Ð´Ð»Ñ Ð´Ð°ÑÐ±Ð¾ÑÐ´Ð°
- GET /reports/dashboard/top-employees — Ð¢Ð¾Ð¿ ÑÐ¾ÑÑÑÐ´Ð½Ð¸ÐºÐ¾Ð² Ð¿Ð¾ Ð¿ÑÐ¾Ð³ÑÐµÑÑÑ
- GET /reports/analytics/by-department — Ð¡ÑÐ°ÑÐ¸ÑÑÐ¸ÐºÐ° Ð¿Ð¾ Ð¾ÑÐ´ÐµÐ»Ð°Ð¼
- GET /reports/analytics/by-department/csv — Ð­ÐºÑÐ¿Ð¾ÑÑ ÑÑÐ°ÑÐ¸ÑÑÐ¸ÐºÐ¸ Ð¿Ð¾ Ð¾ÑÐ´ÐµÐ»Ð°Ð¼ Ð² CSV
- GET /reports/analytics/by-department/excel — Ð­ÐºÑÐ¿Ð¾ÑÑ ÑÑÐ°ÑÐ¸ÑÑÐ¸ÐºÐ¸ Ð¿Ð¾ Ð¾ÑÐ´ÐµÐ»Ð°Ð¼ Ð² Excel
- GET /reports/analytics/competency-usage — ÐÑÐ¿Ð¾Ð»ÑÐ·Ð¾Ð²Ð°Ð½Ð¸Ðµ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ð¹
- GET /reports/analytics/competency-usage/csv — Ð­ÐºÑÐ¿Ð¾ÑÑ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ð¹ Ð² CSV
- GET /reports/analytics/competency-usage/excel — Ð­ÐºÑÐ¿Ð¾ÑÑ ÐºÐ¾Ð¼Ð¿ÐµÑÐµÐ½ÑÐ¸Ð¹ Ð² Excel
- GET / — Root
- GET /health — Health Check

## 2. Frontend tree (src)
frontend\src\App.tsx
frontend\src\index.css
frontend\src\main.tsx
frontend\src\api\auth.ts
frontend\src\api\client.ts
frontend\src\api\competencies.ts
frontend\src\api\departments.ts
frontend\src\api\developmentPlans.ts
frontend\src\api\reports.ts
frontend\src\components\common\AuthProvider.tsx
frontend\src\components\common\CollectionTable.tsx
frontend\src\components\common\FiltersPanel.tsx
frontend\src\components\common\NotificationProvider.tsx
frontend\src\components\common\Notifications.module.css
frontend\src\components\common\RequestState.tsx
frontend\src\components\common\RequireAuth.tsx
frontend\src\components\common\Workspace.module.css
frontend\src\components\layout\Layout.module.css
frontend\src\components\layout\Layout.tsx
frontend\src\components\ui\Button.tsx
frontend\src\components\ui\Controls.module.css
frontend\src\components\ui\Input.tsx
frontend\src\components\ui\Table.module.css
frontend\src\components\ui\Table.tsx
frontend\src\hooks\useAuth.ts
frontend\src\hooks\useCollection.ts
frontend\src\hooks\useDelete.ts
frontend\src\hooks\useNotification.ts
frontend\src\hooks\useRemote.ts
frontend\src\hooks\useSave.ts
frontend\src\pages\Departments.tsx
frontend\src\pages\Home.module.css
frontend\src\pages\Home.tsx
frontend\src\pages\Login.tsx
frontend\src\pages\NotFound.tsx
frontend\src\pages\competencies\CompetenciesList.tsx
frontend\src\pages\competencies\CompetencyForm.tsx
frontend\src\pages\Dashboard\Dashboard.module.css
frontend\src\pages\Dashboard\Dashboard.tsx
frontend\src\pages\plans\PlanRecord.tsx
frontend\src\pages\plans\PlansList.tsx
frontend\src\types\api.ts
frontend\src\types\hr.ts
frontend\src\utils\filters.ts
frontend\src\utils\formatters.ts

## 3. Frontend API layer (полные файлы)
### auth.ts
```ts
import { apiClient } from './client'
import type { User } from '../types/hr'

export interface LoginSession {
  access_token: string  
  token_type: string
  user: User
}

export async function login(email: string, password: string): Promise<LoginSession> {
  const body = new URLSearchParams()
  body.append('username', email)
  body.append('password', password)

  const response = await apiClient.post<LoginSession>('/auth/login', body, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return response.data
}

export async function getMe(): Promise<User> {
  const response = await apiClient.get<User>('/auth/me')
  return response.data
}
```
### client.ts
```ts
import axios from 'axios'
import type { ApiErrorBody } from '../types/api'

export class ApiError extends Error {
  readonly status?: number

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 12_000,
  headers: { Accept: 'application/json' },
})

// === РҐР РђРќР•РќРР• РўРћРљР•РќРђ Р’ LOCALSTORAGE ===
const TOKEN_KEY = 'access_token'

function readToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

function writeToken(value: string | null) {
  if (value) {
    localStorage.setItem(TOKEN_KEY, value)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export function setAccessToken(value: string | null) {
  writeToken(value)
}

export function getAccessToken(): string | null {
  return readToken()
}

const expiryListeners = new Set<() => void>()

export function onSessionExpired(listener: () => void) {
  expiryListeners.add(listener)
  return () => { expiryListeners.delete(listener) }
}

// === РРќРўР•Р РЎР•РџРўРћР  Р—РђРџР РћРЎРћР’ ===
apiClient.interceptors.request.use((request) => {
  const currentToken = readToken()
  if (currentToken && !request.headers.has('Authorization')) {
    request.headers.set('Authorization', `Bearer ${currentToken}`)
  }
  return request
})

// === РРќРўР•Р РЎР•РџРўРћР  РћРўР’Р•РўРћР’ ===
apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isCancel(error) || !axios.isAxiosError<ApiErrorBody>(error)) {
      return Promise.reject(error)
    }

    const status = error.response?.status
    
    // РџСЂРё 401 вЂ” РѕС‡РёС‰Р°РµРј С‚РѕРєРµРЅ Рё СѓРІРµРґРѕРјР»СЏРµРј СЃР»СѓС€Р°С‚РµР»РµР№
    if (status === 401) {
      const currentToken = readToken()
      if (currentToken && error.config?.headers?.get('Authorization') === `Bearer ${currentToken}`) {
        writeToken(null)
        for (const listener of expiryListeners) listener()
      }
    }

    const detail = error.response?.data?.detail
    let message = 'РќРµ СѓРґР°Р»РѕСЃСЊ РІС‹РїРѕР»РЅРёС‚СЊ Р·Р°РїСЂРѕСЃ.'
    if (error.code === 'ECONNABORTED') {
      message = 'РЎРµСЂРІРµСЂ РЅРµ РѕС‚РІРµС‚РёР» РІРѕРІСЂРµРјСЏ. РџРѕРІС‚РѕСЂРёС‚Рµ РїРѕРїС‹С‚РєСѓ.'
    } else if (!status && error.request) {
      message = 'РќРµС‚ СЃРѕРµРґРёРЅРµРЅРёСЏ СЃ API. РџСЂРѕРІРµСЂСЊС‚Рµ, Р·Р°РїСѓС‰РµРЅ Р»Рё СЃРµСЂРІРµСЂ.'
    } else if (status && status >= 500) {
      message = 'РЎРµСЂРІРµСЂ РЅРµ СЃРјРѕРі РІС‹РїРѕР»РЅРёС‚СЊ Р·Р°РїСЂРѕСЃ. РџРѕРІС‚РѕСЂРёС‚Рµ РїРѕРїС‹С‚РєСѓ.'
    } else if (typeof detail === 'string' && detail) {
      message = detail
    } else if (status === 401) {
      message = 'Р’РѕР№РґРёС‚Рµ РІ СЃРёСЃС‚РµРјСѓ.'
    } else if (status === 403) {
      message = 'РќРµРґРѕСЃС‚Р°С‚РѕС‡РЅРѕ РїСЂР°РІ РґР»СЏ СЌС‚РѕР№ РѕРїРµСЂР°С†РёРё.'
    } else if (status === 404) {
      message = 'Р—Р°РїРёСЃСЊ РЅРµ РЅР°Р№РґРµРЅР°.'
    } else if (status === 422) {
      message = 'РџСЂРѕРІРµСЂСЊС‚Рµ РІРІРµРґС‘РЅРЅС‹Рµ РґР°РЅРЅС‹Рµ.'
    }
    return Promise.reject(new ApiError(message, status))
  },
)

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'РќРµ СѓРґР°Р»РѕСЃСЊ РІС‹РїРѕР»РЅРёС‚СЊ Р·Р°РїСЂРѕСЃ.'
}
```
### competencies.ts
```ts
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
  async delete(id: number) {
    await apiClient.delete(`/competencies/${id}`)
  },
}

```
### departments.ts
```ts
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
}

```
### developmentPlans.ts
```ts
import { apiClient } from './client'
import type { ListParams, Page } from '../types/api'
import type { DevelopmentPlan, PlanPeriod, PlanStatus } from '../types/hr'

export type PlanSort = 'id' | 'status' | 'start_date' | 'created_at'

export interface PlanFilters {
  min_id?: string
  max_id?: string
  status_filter?: PlanStatus
  start_date_from?: string
  start_date_to?: string
  search?: string
}

export const developmentPlansApi = {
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
  async submit(id: number) {
    return (await apiClient.patch<DevelopmentPlan>(`/development-plans/${id}/submit`)).data
  },
  async decide(id: number, decision: 'approve' | 'reject', comment: string) {
    return (await apiClient.patch<DevelopmentPlan>(`/development-plans/${id}/${decision}`, {
      manager_comment: comment || null,
    })).data
  },
  async completeActivity(planId: number, activityId: number) {
    return (await apiClient.patch<DevelopmentPlan>(`/development-plans/${planId}/complete-activity`, {
      activity_id: activityId,
    })).data
  },
  async delete(id: number) {
    await apiClient.delete(`/development-plans/${id}`)
  },
}

```
### reports.ts
```ts
import { apiClient } from './client'

// === РРЅС‚РµСЂС„РµР№СЃС‹ (РґРѕР»Р¶РЅС‹ СЃРѕРІРїР°РґР°С‚СЊ СЃ РѕС‚РІРµС‚Р°РјРё Р±СЌРєРµРЅРґР°) ===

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

// === API РљР»РёРµРЅС‚ ===

export const reportsApi = {
  // === Р”Р°С€Р±РѕСЂРґ ===
  async getKPI(period: string = 'month') {
    return (await apiClient.get<KPISummary>('/reports/dashboard/kpi', { params: { period } })).data
  },
  async getTopEmployees(limit: number = 5) {
    return (await apiClient.get<TopEmployee[]>('/reports/dashboard/top-employees', { params: { limit } })).data
  },

  // === РђРЅР°Р»РёС‚РёРєР° РїРѕ РѕС‚РґРµР»Р°Рј ===
  async getDepartmentStats() {
    return (await apiClient.get<DepartmentStats[]>('/reports/analytics/by-department')).data
  },
  async exportDepartmentStatsCSV() {
    // Р’РђР–РќРћ: responseType: 'blob' РґР»СЏ СЃРєР°С‡РёРІР°РЅРёСЏ С„Р°Р№Р»РѕРІ
    return (await apiClient.get('/reports/analytics/by-department/csv', { responseType: 'blob' })).data
  },
  async exportDepartmentStatsExcel() {
    return (await apiClient.get('/reports/analytics/by-department/excel', { responseType: 'blob' })).data
  },

  // === РђРЅР°Р»РёС‚РёРєР° РїРѕ РєРѕРјРїРµС‚РµРЅС†РёСЏРј ===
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
```
## 4. App.tsx (роуты)
```tsx
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './components/common/AuthProvider'
import { NotificationProvider } from './components/common/NotificationProvider'
import { RequireAuth } from './components/common/RequireAuth'
import { Layout } from './components/layout/Layout'
import { Departments } from './pages/Departments'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { NotFound } from './pages/NotFound'
import { CompetenciesList } from './pages/competencies/CompetenciesList'
import { CompetencyForm } from './pages/competencies/CompetencyForm'
import { PlanRecord } from './pages/plans/PlanRecord'
import { PlansList } from './pages/plans/PlansList'
import { Dashboard } from './pages/Dashboard/Dashboard'

export default function App() {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <AuthProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="login" element={<Login />} />
              <Route element={<RequireAuth />}>
                <Route path="development-plans" element={<PlansList />} />
                <Route path="development-plans/new" element={<PlanRecord mode="form" />} />
                <Route path="development-plans/:id" element={<PlanRecord mode="details" />} />
                <Route path="development-plans/:id/edit" element={<PlanRecord mode="form" />} />
                <Route path="competencies" element={<CompetenciesList />} />
                <Route path="competencies/new" element={<CompetencyForm />} />
                <Route path="competencies/:id/edit" element={<CompetencyForm />} />
                <Route path="departments" element={<Departments />} />
                <Route path="dashboard" element={<Dashboard />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </AuthProvider>
      </NotificationProvider>
    </BrowserRouter>
  )
}

```
## 5. Pages: какие api импортируют и что экспортируют
### frontend\src\pages\Departments.tsx
import { departmentsApi } from '../api/departments'
import type { DepartmentSort } from '../api/departments'
export function Departments() {
### frontend\src\pages\Home.tsx
export function Home() {
### frontend\src\pages\Login.tsx
import { errorMessage } from '../api/client'
export function Login() {
### frontend\src\pages\NotFound.tsx
export function NotFound() {
### frontend\src\pages\competencies\CompetenciesList.tsx
import { competenciesApi } from '../../api/competencies'
import type { CompetencySort } from '../../api/competencies'
export function CompetenciesList() {
### frontend\src\pages\competencies\CompetencyForm.tsx
import { competenciesApi } from '../../api/competencies'
export function CompetencyForm() {
### frontend\src\pages\Dashboard\Dashboard.tsx
import { reportsApi } from '../../api/reports'
import type { KPISummary, TopEmployee } from '../../api/reports'
export function Dashboard() {
### frontend\src\pages\plans\PlanRecord.tsx
import { ApiError, errorMessage } from '../../api/client'
import { developmentPlansApi } from '../../api/developmentPlans'
export function PlanRecord({ mode }: { mode: 'form' | 'details' }) {
### frontend\src\pages\plans\PlansList.tsx
import { developmentPlansApi } from '../../api/developmentPlans'
import type { PlanSort } from '../../api/developmentPlans'
export function PlansList() {

