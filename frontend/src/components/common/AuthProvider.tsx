import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { login, getMe } from '../../api/auth'
import { getAccessToken, onSessionExpired, setAccessToken } from '../../api/client'
import { AuthContext } from '../../hooks/useAuth'
import { useNotification } from '../../hooks/useNotification'
import type { User } from '../../types/hr'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [initialized, setInitialized] = useState(false)
  const notify = useNotification()
  const navigate = useNavigate()
  const location = useLocation()

  // Восстановление сессии при загрузке: невалидный токен очищаем молча,
  // без тоста и редиректа — пользователь ещё не входил в систему.
  useEffect(() => {
    const token = getAccessToken()
    if (!token) {
      setInitialized(true)
      return
    }
    getMe()
      .then(setUser)
      .catch(() => {
        setAccessToken(null)
        setUser(null)
      })
      .finally(() => setInitialized(true))
  }, [])

  // Истечение сессии во время работы: тост и редирект только если
  // пользователь не находится уже на странице входа.
  useEffect(() => {
    return onSessionExpired(() => {
      setUser(null)
      if (location.pathname !== '/login') {
        notify('Срок действия сеанса истёк. Войдите снова.', 'info')
        navigate('/login', { replace: true })
      }
    })
  }, [notify, navigate, location.pathname])

  async function signIn(email: string, password: string) {
    const session = await login(email, password)
    setAccessToken(session.access_token)
    setUser(session.user)
  }

  function signOut() {
    setAccessToken(null)
    setUser(null)
    navigate('/login', { replace: true })
  }

  if (!initialized) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#f5f7f3', color: '#192d26', fontFamily: 'system-ui, sans-serif',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: 44, height: 44, margin: '0 auto 12px', borderRadius: '50%',
            border: '4px solid #dce5dc', borderTopColor: '#1f6f4a', animation: 'hr-spin 0.9s linear infinite',
          }} />
          <style>{'@keyframes hr-spin { to { transform: rotate(360deg) } }'}</style>
          Загрузка HR-портала…
        </div>
      </div>
    )
  }

  return <AuthContext.Provider value={{ user, signIn, signOut }}>{children}</AuthContext.Provider>
}