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