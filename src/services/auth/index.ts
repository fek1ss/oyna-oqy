// Выбор реализации авторизации по переменной окружения VITE_AUTH_PROVIDER.
// Чтобы подключить настоящего провайдера: создайте класс, реализующий AuthService
// (например, SupabaseAuthService), и добавьте его в switch ниже.
import { MockAuthService } from './mock'
import type { AuthService } from './types'

export * from './types'

export const authProvider: string = import.meta.env.VITE_AUTH_PROVIDER || 'mock'

function createAuthService(): AuthService {
  switch (authProvider) {
    case 'mock':
      return new MockAuthService()
    default:
      throw new Error(`Unknown VITE_AUTH_PROVIDER: ${authProvider}`)
  }
}

export const auth: AuthService = createAuthService()

/** Мок в режиме разработки: можно показать подсказку с тестовым кодом. */
export const isMockDev = import.meta.env.DEV && authProvider === 'mock'
