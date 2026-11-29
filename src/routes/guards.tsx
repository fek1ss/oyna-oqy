// Защита маршрутов по сессии из стора (копия AuthService, см. useAuthSync).
import { useEffect } from 'react'
import { Navigate, Outlet } from 'react-router'
import { auth } from '../services/auth'
import { useApp } from '../store/app'

export const CHILD_STEP = '/register?step=child'

/** Главная и игры: только после входа и заполненных данных ребёнка. */
export function RequireAuth() {
  const user = useApp((s) => s.currentUser)
  const child = useApp((s) => s.child)
  const firstLaunchDone = useApp((s) => s.firstLaunchDone)
  if (!user) return <Navigate to={firstLaunchDone ? '/welcome' : '/language'} replace />
  if (!child) return <Navigate to={CHILD_STEP} replace />
  return <Outlet />
}

/** Язык, онбординг, приветствие, вход, регистрация: только для гостя.
 *  allowIncomplete — пустить вошедшего без данных ребёнка (шаг «Ребёнок» в регистрации). */
export function GuestOnly({ allowIncomplete = false }: { allowIncomplete?: boolean }) {
  const user = useApp((s) => s.currentUser)
  const child = useApp((s) => s.child)
  if (user && child) return <Navigate to="/" replace />
  if (user && !allowIncomplete) return <Navigate to={CHILD_STEP} replace />
  return <Outlet />
}

/** При запуске сверяет копию сессии в сторе с AuthService (сессию могли завершить). */
export function useAuthSync() {
  const setSession = useApp((s) => s.setSession)
  useEffect(() => {
    let alive = true
    auth
      .getCurrentUser()
      .then((u) => alive && setSession(u))
      // Нет связи или сбой провайдера — оставляем сохранённую сессию, чтобы игры работали офлайн.
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [setSession])
}
