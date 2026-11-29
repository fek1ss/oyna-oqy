// ВРЕМЕННАЯ ЗАГЛУШКА для разработки. Не для реальных пользователей.
// Все «серверные» данные лежат в localStorage этого браузера, SMS не отправляются,
// код подтверждения всегда 123456, «Google» создаёт тестового пользователя.
// Пароль хранится не открытым текстом, а как SHA-256(соль + пароль), но это всё равно
// не защита: настоящую проверку паролей должен делать сервер.
import { AuthError, type AuthService, type AuthUser, type Child, type SendCodeResult } from './types'

const STORAGE_KEY = 'oyna-oqy-mock-auth'
const MOCK_CODE = '123456'
const RESEND_SEC = 60
const MAX_ATTEMPTS = 5
const CODE_TTL_MS = 10 * 60_000
const VERIFIED_TTL_MS = 30 * 60_000
const GOOGLE_TEST_EMAIL = 'test.parent@example.com'

interface MockUser {
  id: string
  method: AuthUser['method']
  phone?: string
  email?: string
  salt?: string
  passwordHash?: string
  child: Child | null
}

interface MockCode {
  sentAt: number
  attempts: number
  verifiedAt?: number
}

interface MockDb {
  users: MockUser[]
  codes: Record<string, MockCode>
  sessionUserId: string | null
}

function load(): MockDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as MockDb
  } catch {
    // повреждённые данные мока просто сбрасываем
  }
  return { users: [], codes: {}, sessionUserId: null }
}

function save(db: MockDb) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
}

/** Имитация сети: задержка и ошибка, если устройство офлайн. */
async function network() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new AuthError('network')
  await new Promise((r) => setTimeout(r, 300 + Math.random() * 400))
}

function toPublic(u: MockUser): AuthUser {
  return { id: u.id, method: u.method, phone: u.phone, email: u.email, child: u.child }
}

function randomHex(bytes: number): string {
  const a = new Uint8Array(bytes)
  crypto.getRandomValues(a)
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('')
}

function newId(): string {
  return typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : randomHex(16)
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(salt + password)
  // crypto.subtle есть только в безопасном контексте (HTTPS или localhost).
  // При открытии dev-сервера по IP в локальной сети его нет, поэтому есть запасной вариант.
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  return sha256Js(data)
}

/** SHA-256 на чистом JS — только как запасной вариант для мока без crypto.subtle. */
function sha256Js(data: Uint8Array): string {
  const primes: number[] = []
  for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p !== 0)) primes.push(n)
  const frac = (x: number) => ((x - Math.floor(x)) * 2 ** 32) >>> 0
  const K = primes.map((p) => frac(Math.cbrt(p)))
  const H = primes.slice(0, 8).map((p) => frac(Math.sqrt(p)))

  const len = data.length
  const buf = new Uint8Array(((len + 9 + 63) >> 6) << 6)
  buf.set(data)
  buf[len] = 0x80
  const view = new DataView(buf.buffer)
  view.setUint32(buf.length - 8, Math.floor((len * 8) / 2 ** 32))
  view.setUint32(buf.length - 4, (len * 8) >>> 0)

  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  const W = new Array<number>(64)
  for (let off = 0; off < buf.length; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(off + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3)
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10)
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0
    }
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      h = g
      g = f
      f = e
      e = (d + t1) | 0
      d = c
      c = b
      b = a
      a = (t1 + t2) | 0
    }
    const add = [a, b, c, d, e, f, g, h]
    for (let i = 0; i < 8; i++) H[i] = (H[i] + add[i]) | 0
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('')
}

export class MockAuthService implements AuthService {
  async sendPhoneCode(phone: string): Promise<SendCodeResult> {
    await network()
    const db = load()
    const prev = db.codes[phone]
    if (prev) {
      const wait = Math.ceil((prev.sentAt + RESEND_SEC * 1000 - Date.now()) / 1000)
      if (wait > 0) throw new AuthError('too_soon', { retryAfterSec: wait })
    }
    db.codes[phone] = { sentAt: Date.now(), attempts: 0 }
    save(db)
    return { resendAfterSec: RESEND_SEC }
  }

  async verifyPhoneCode(phone: string, code: string): Promise<void> {
    await network()
    const db = load()
    const entry = db.codes[phone]
    if (!entry || Date.now() - entry.sentAt > CODE_TTL_MS) throw new AuthError('code_expired')
    if (entry.attempts >= MAX_ATTEMPTS) throw new AuthError('too_many_attempts')
    if (code !== MOCK_CODE) {
      entry.attempts += 1
      save(db)
      const left = MAX_ATTEMPTS - entry.attempts
      throw left > 0 ? new AuthError('invalid_code', { attemptsLeft: left }) : new AuthError('too_many_attempts')
    }
    entry.verifiedAt = Date.now()
    save(db)
  }

  async registerWithPassword(phone: string, password: string): Promise<AuthUser> {
    await network()
    const db = load()
    const entry = db.codes[phone]
    if (!entry?.verifiedAt || Date.now() - entry.verifiedAt > VERIFIED_TTL_MS) {
      throw new AuthError('phone_not_verified')
    }
    if (db.users.some((u) => u.phone === phone)) throw new AuthError('phone_taken')
    const salt = randomHex(16)
    const user: MockUser = {
      id: newId(),
      method: 'phone',
      phone,
      salt,
      passwordHash: await hashPassword(password, salt),
      child: null,
    }
    db.users.push(user)
    delete db.codes[phone]
    db.sessionUserId = user.id
    save(db)
    return toPublic(user)
  }

  async loginWithPassword(phone: string, password: string): Promise<AuthUser> {
    await network()
    const db = load()
    const user = db.users.find((u) => u.phone === phone)
    if (!user?.salt || !user.passwordHash) throw new AuthError('wrong_credentials')
    if ((await hashPassword(password, user.salt)) !== user.passwordHash) throw new AuthError('wrong_credentials')
    db.sessionUserId = user.id
    save(db)
    return toPublic(user)
  }

  async signInWithGoogle(): Promise<AuthUser> {
    await network()
    const db = load()
    let user = db.users.find((u) => u.method === 'google' && u.email === GOOGLE_TEST_EMAIL)
    if (!user) {
      user = { id: newId(), method: 'google', email: GOOGLE_TEST_EMAIL, child: null }
      db.users.push(user)
    }
    db.sessionUserId = user.id
    save(db)
    return toPublic(user)
  }

  async saveChild(child: Child): Promise<AuthUser> {
    await network()
    const db = load()
    const user = db.users.find((u) => u.id === db.sessionUserId)
    if (!user) throw new AuthError('not_signed_in')
    user.child = { name: child.name, age: child.age }
    save(db)
    return toPublic(user)
  }

  async signOut(): Promise<void> {
    const db = load()
    db.sessionUserId = null
    save(db)
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    const db = load()
    const user = db.users.find((u) => u.id === db.sessionUserId)
    return user ? toPublic(user) : null
  }
}
