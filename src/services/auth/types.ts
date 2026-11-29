// Контракт авторизации. Экраны работают только с этим интерфейсом,
// поэтому мок можно заменить настоящим провайдером, не трогая UI.

export type AuthMethod = 'phone' | 'google'

export type ChildAge = 3 | 4 | 5 | 6 | 7
export const CHILD_AGES: ChildAge[] = [3, 4, 5, 6, 7]

export interface Child {
  name: string
  age: ChildAge
}

export interface AuthUser {
  id: string
  method: AuthMethod
  /** Номер в формате +7XXXXXXXXXX (для method = 'phone'). */
  phone?: string
  /** Почта аккаунта Google (для method = 'google'). */
  email?: string
  /** null — данные ребёнка ещё не заполнены (например, сразу после входа через Google). */
  child: Child | null
}

export type AuthErrorCode =
  | 'network'
  | 'invalid_code'
  | 'too_many_attempts'
  | 'code_expired'
  | 'too_soon'
  | 'phone_taken'
  | 'phone_not_verified'
  | 'wrong_credentials'
  | 'not_signed_in'
  | 'cancelled'
  | 'unknown'

export class AuthError extends Error {
  readonly code: AuthErrorCode
  /** Сколько попыток ввода кода осталось (для invalid_code). */
  readonly attemptsLeft?: number
  /** Через сколько секунд можно повторить (для too_soon). */
  readonly retryAfterSec?: number

  constructor(code: AuthErrorCode, extra: { attemptsLeft?: number; retryAfterSec?: number } = {}) {
    super(code)
    this.name = 'AuthError'
    this.code = code
    this.attemptsLeft = extra.attemptsLeft
    this.retryAfterSec = extra.retryAfterSec
  }
}

export interface SendCodeResult {
  /** Через сколько секунд можно запросить код снова. */
  resendAfterSec: number
}

export interface AuthService {
  /** Отправить SMS с кодом. phone — +7XXXXXXXXXX. */
  sendPhoneCode(phone: string): Promise<SendCodeResult>
  /** Проверить код. Ошибки: invalid_code (с attemptsLeft), too_many_attempts, code_expired. */
  verifyPhoneCode(phone: string, code: string): Promise<void>
  /** Создать аккаунт по подтверждённому номеру и сразу войти. Ошибки: phone_taken, phone_not_verified. */
  registerWithPassword(phone: string, password: string): Promise<AuthUser>
  /** Ошибка: wrong_credentials. */
  loginWithPassword(phone: string, password: string): Promise<AuthUser>
  /** Вход или регистрация через Google. У нового аккаунта child = null. */
  signInWithGoogle(): Promise<AuthUser>
  /** Сохранить данные ребёнка для текущего пользователя. */
  saveChild(child: Child): Promise<AuthUser>
  signOut(): Promise<void>
  /** Текущая сессия или null. Должен работать и без сети (из локального кэша сессии). */
  getCurrentUser(): Promise<AuthUser | null>
}
