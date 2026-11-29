import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser, Child } from '../services/auth'
import type { Lang } from './settings'

/** Пользователь без данных ребёнка: они хранятся отдельно в `child`. */
export type SessionUser = Omit<AuthUser, 'child'>

interface AppState {
  /** Пройдены выбор языка и онбординг. */
  firstLaunchDone: boolean
  /** Язык экранов для родителя. Не путать с языком озвучки игр (settings.lang). */
  language: Lang
  /** Копия текущей сессии из AuthService — для мгновенной защиты маршрутов при запуске. */
  currentUser: SessionUser | null
  child: Child | null
  setLanguage: (language: Lang) => void
  setFirstLaunchDone: () => void
  /** Обновить сессию по ответу AuthService. null — выход. */
  setSession: (user: AuthUser | null) => void
}

export const useApp = create<AppState>()(
  persist(
    (set) => ({
      firstLaunchDone: false,
      language: 'ru',
      currentUser: null,
      child: null,
      setLanguage: (language) => set({ language }),
      setFirstLaunchDone: () => set({ firstLaunchDone: true }),
      setSession: (user) => {
        if (!user) return set({ currentUser: null, child: null })
        const { child, ...rest } = user
        set({ currentUser: rest, child })
      },
    }),
    { name: 'oyna-oqy-app', version: 1 },
  ),
)
