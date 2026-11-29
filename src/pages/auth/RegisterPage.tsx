// Регистрация по шагам. Шаг хранится в ?step=…, поэтому работает системная кнопка «назад».
// Телефон: способ → номер → код → пароль → ребёнок. Google: способ → ребёнок.
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { formatPhone, PHONE_DIGITS, PhoneField, toE164 } from '../../components/auth/phone'
import {
  AuthLayout,
  authErrorText,
  Button,
  Divider,
  FormError,
  GoogleButton,
  Heading,
  Notice,
  PasswordField,
  TextField,
} from '../../components/auth/ui'
import { fmt, useT } from '../../i18n'
import { auth, AuthError, CHILD_AGES, isMockDev, type ChildAge } from '../../services/auth'
import { useApp } from '../../store/app'

type Step = 'method' | 'phone' | 'code' | 'password' | 'child'
const PHONE_STEPS: Step[] = ['method', 'phone', 'code', 'password', 'child']
const CODE_LEN = 6
const MIN_PASSWORD = 8
const MAX_NAME = 30

// Черновик живёт, пока открыто приложение: можно сходить на «Политику» и вернуться.
let phoneDraft = ''
let childDraft: { name: string; age: ChildAge | null; consent: boolean } = { name: '', age: null, consent: false }

export default function RegisterPage() {
  const t = useT()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const user = useApp((s) => s.currentUser)
  const child = useApp((s) => s.child)

  const [phone, setPhoneState] = useState(phoneDraft)
  const setPhone = (d: string) => {
    phoneDraft = d
    setPhoneState(d)
  }
  const [resendAt, setResendAt] = useState(0)
  const [verified, setVerified] = useState(false)

  // Какой шаг можно показать при текущем состоянии.
  const requested = (params.get('step') ?? 'method') as Step
  let step: Step = PHONE_STEPS.includes(requested) ? requested : 'method'
  if (user && !child) step = 'child' // вошли (например, через Google), но ребёнка нет
  else if (step === 'child' && !user) step = 'method'
  else if (step === 'code' && (phone.length !== PHONE_DIGITS || !resendAt)) step = phone ? 'phone' : 'method'
  else if (step === 'password' && !verified) step = 'method'

  useEffect(() => {
    if (step !== requested) setParams({ step }, { replace: true })
  }, [step, requested, setParams])

  const go = (s: Step) => setParams({ step: s })
  const back = (s: Step) => setParams({ step: s }, { replace: true })

  const stepLabel = (() => {
    if (step === 'method') return undefined
    if (step === 'child' && user?.method === 'google') return fmt(t.register.stepOf, { n: 2, total: 2 })
    return fmt(t.register.stepOf, { n: PHONE_STEPS.indexOf(step) + 1, total: PHONE_STEPS.length })
  })()
  const top = stepLabel && <span className="text-base font-semibold text-slate-500">{stepLabel}</span>

  switch (step) {
    case 'method':
      return <MethodStep onPhone={() => go('phone')} onBack={() => nav('/welcome')} />
    case 'phone':
      return (
        <PhoneStep
          top={top}
          phone={phone}
          setPhone={setPhone}
          onBack={() => back('method')}
          onSent={(sec) => {
            setResendAt(Date.now() + sec * 1000)
            go('code')
          }}
        />
      )
    case 'code':
      return (
        <CodeStep
          top={top}
          phone={phone}
          resendAt={resendAt}
          setResendAt={setResendAt}
          onBack={() => back('phone')}
          onVerified={() => {
            setVerified(true)
            go('password')
          }}
        />
      )
    case 'password':
      return <PasswordStep top={top} phone={phone} onBack={() => back('phone')} />
    case 'child':
      return (
        <ChildStep
          top={top}
          onDone={() => {
            phoneDraft = ''
            childDraft = { name: '', age: null, consent: false }
          }}
        />
      )
  }
}

type Top = { top?: ReactNode }

function MethodStep({ onPhone, onBack }: { onPhone: () => void; onBack: () => void }) {
  const t = useT()
  const nav = useNavigate()
  const setSession = useApp((s) => s.setSession)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const google = async () => {
    setError('')
    setBusy(true)
    try {
      // Дальше маршрут сам решит: есть ребёнок — на главную, нет — шаг «Ребёнок».
      setSession(await auth.signInWithGoogle())
    } catch (e) {
      setError(authErrorText(t, e))
      setBusy(false)
    }
  }

  return (
    <AuthLayout onBack={onBack}>
      <Heading focus>{t.register.methodTitle}</Heading>
      <div className="flex flex-col gap-4">
        <Button onClick={onPhone}>{t.register.byPhone}</Button>
        <Divider />
        <GoogleButton onClick={google} loading={busy} />
      </div>
      <FormError>{error}</FormError>
      <Button variant="link" onClick={() => nav('/login')}>
        {t.register.haveAccount}
      </Button>
    </AuthLayout>
  )
}

function PhoneStep({
  top,
  phone,
  setPhone,
  onBack,
  onSent,
}: Top & { phone: string; setPhone: (d: string) => void; onBack: () => void; onSent: (resendSec: number) => void }) {
  const t = useT()
  const [fieldError, setFieldError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (phone.length !== PHONE_DIGITS) {
      setFieldError(phone ? t.validation.phoneInvalid : t.validation.phoneEmpty)
      input.current?.focus()
      return
    }
    setFieldError('')
    setBusy(true)
    try {
      const res = await auth.sendPhoneCode(toE164(phone))
      onSent(res.resendAfterSec)
    } catch (err) {
      // Код уже отправлен недавно — просто идём его вводить.
      if (err instanceof AuthError && err.code === 'too_soon') onSent(err.retryAfterSec ?? 60)
      else {
        setError(authErrorText(t, err))
        setBusy(false)
      }
    }
  }

  return (
    <AuthLayout onBack={onBack} top={top}>
      <Heading>{t.register.phoneTitle}</Heading>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <PhoneField
          ref={input}
          label={t.fields.phone}
          hint={t.register.phoneHint}
          digits={phone}
          onDigits={(d) => {
            setPhone(d)
            if (fieldError && d.length === PHONE_DIGITS) setFieldError('')
          }}
          error={fieldError}
          autoFocus
        />
        <FormError>{error}</FormError>
        <Button type="submit" loading={busy}>
          {t.register.getCode}
        </Button>
      </form>
    </AuthLayout>
  )
}

/** Секунды до момента `at`, обновляется раз в секунду. */
function useSecondsLeft(at: number): number {
  const [now, setNow] = useState(() => Date.now())
  const left = Math.max(0, Math.ceil((at - now) / 1000))
  useEffect(() => {
    setNow(Date.now())
    const id = window.setInterval(() => {
      const n = Date.now()
      setNow(n)
      if (n >= at) window.clearInterval(id)
    }, 1000)
    return () => window.clearInterval(id)
  }, [at])
  return left
}

function CodeStep({
  top,
  phone,
  resendAt,
  setResendAt,
  onBack,
  onVerified,
}: Top & { phone: string; resendAt: number; setResendAt: (at: number) => void; onBack: () => void; onVerified: () => void }) {
  const t = useT()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [locked, setLocked] = useState(false)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const left = useSecondsLeft(resendAt)

  const verify = async (value: string) => {
    if (busy || locked) return
    setNotice('')
    if (value.length !== CODE_LEN) {
      setError(t.validation.codeInvalid)
      input.current?.focus()
      return
    }
    setError('')
    setBusy(true)
    try {
      await auth.verifyPhoneCode(toE164(phone), value)
      onVerified()
    } catch (err) {
      setBusy(false)
      setCode('')
      setError(authErrorText(t, err))
      if (err instanceof AuthError && (err.code === 'too_many_attempts' || err.code === 'code_expired')) setLocked(true)
      else input.current?.focus()
    }
  }

  const resend = async () => {
    setError('')
    setNotice('')
    try {
      const res = await auth.sendPhoneCode(toE164(phone))
      setResendAt(Date.now() + res.resendAfterSec * 1000)
      setLocked(false)
      setCode('')
      setNotice(t.register.codeResent)
      input.current?.focus()
    } catch (err) {
      if (err instanceof AuthError && err.code === 'too_soon') setResendAt(Date.now() + (err.retryAfterSec ?? 60) * 1000)
      setError(authErrorText(t, err))
    }
  }

  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`

  return (
    <AuthLayout onBack={onBack} top={top}>
      <Heading sub={fmt(t.register.codeSent, { phone: formatPhone(phone).replace(/ /g, ' ').replace(/-/g, '‑') })}>{t.register.codeTitle}</Heading>
      {isMockDev && <p className="rounded-2xl bg-amber-50 border-2 border-dashed border-amber-300 p-3 text-amber-800">{t.register.devHint}</p>}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void verify(code)
        }}
        className="flex flex-col gap-5"
      >
        <TextField
          ref={input}
          label={t.register.codeLabel}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={CODE_LEN}
          autoFocus
          disabled={locked}
          value={code}
          error={error}
          inputClassName="text-center text-3xl tracking-[0.5em] font-bold"
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, '').slice(0, CODE_LEN)
            setCode(v)
            if (v.length === CODE_LEN) void verify(v)
          }}
        />
        <Notice>{notice}</Notice>
        <Button type="submit" loading={busy} disabled={locked}>
          {t.register.verify}
        </Button>
      </form>
      <div className="flex flex-col items-center gap-1">
        {left > 0 ? (
          <p className="min-h-12 grid place-items-center text-slate-500" aria-live="off">
            {fmt(t.register.resendIn, { time: mmss })}
          </p>
        ) : (
          <Button variant="link" onClick={resend}>
            {t.register.resend}
          </Button>
        )}
        <Button variant="link" onClick={onBack}>
          {t.register.changePhone}
        </Button>
      </div>
    </AuthLayout>
  )
}

function PasswordStep({ top, phone, onBack }: Top & { phone: string; onBack: () => void }) {
  const t = useT()
  const setSession = useApp((s) => s.setSession)
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [errors, setErrors] = useState<{ password?: string; repeat?: string }>({})
  const [error, setError] = useState('')
  const [taken, setTaken] = useState(false)
  const [busy, setBusy] = useState(false)
  const first = useRef<HTMLInputElement>(null)
  const second = useRef<HTMLInputElement>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const next: typeof errors = {}
    if (!password) next.password = t.validation.passwordEmpty
    else if (password.length < MIN_PASSWORD) next.password = t.validation.passwordShort
    if (!next.password && repeat !== password) next.repeat = t.validation.passwordMismatch
    setErrors(next)
    if (next.password) return first.current?.focus()
    if (next.repeat) return second.current?.focus()

    setBusy(true)
    try {
      // После создания аккаунта маршрут сам переключится на шаг «Ребёнок».
      setSession(await auth.registerWithPassword(toE164(phone), password))
    } catch (err) {
      setBusy(false)
      setTaken(err instanceof AuthError && err.code === 'phone_taken')
      setError(authErrorText(t, err))
    }
  }

  return (
    <AuthLayout onBack={onBack} top={top}>
      <Heading>{t.register.passwordTitle}</Heading>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        {/* Скрытое поле с номером помогает менеджерам паролей сохранить пару логин/пароль. */}
        <input type="tel" autoComplete="username" value={toE164(phone)} readOnly hidden />
        <PasswordField
          ref={first}
          label={t.fields.password}
          hint={t.register.passwordHint}
          autoComplete="new-password"
          autoFocus
          value={password}
          error={errors.password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <PasswordField
          ref={second}
          label={t.register.passwordRepeat}
          autoComplete="new-password"
          value={repeat}
          error={errors.repeat}
          onChange={(e) => setRepeat(e.target.value)}
        />
        <FormError>
          {error}
          {taken && (
            <>
              {' '}
              <Link to="/login" className="underline">
                {t.login.submit}
              </Link>
            </>
          )}
        </FormError>
        <Button type="submit" loading={busy}>
          {t.register.createAccount}
        </Button>
      </form>
    </AuthLayout>
  )
}

function ChildStep({ top, onDone }: Top & { onDone: () => void }) {
  const t = useT()
  const nav = useNavigate()
  const setSession = useApp((s) => s.setSession)
  const [name, setNameState] = useState(childDraft.name)
  const [age, setAgeState] = useState<ChildAge | null>(childDraft.age)
  const [consent, setConsentState] = useState(childDraft.consent)
  const [errors, setErrors] = useState<{ name?: string; age?: string }>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const ageRef = useRef<HTMLInputElement>(null)

  const setName = (v: string) => {
    childDraft.name = v
    setNameState(v)
  }
  const setAge = (v: ChildAge) => {
    childDraft.age = v
    setAgeState(v)
    setErrors((e) => ({ ...e, age: undefined }))
  }
  const setConsent = (v: boolean) => {
    childDraft.consent = v
    setConsentState(v)
  }

  const cancel = async () => {
    await auth.signOut()
    setSession(null)
    nav('/welcome', { replace: true })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!consent) return
    setError('')
    const trimmed = name.trim().replace(/\s+/g, ' ')
    const next: typeof errors = {}
    if (!trimmed) next.name = t.validation.nameEmpty
    else if (trimmed.length > MAX_NAME) next.name = t.validation.nameTooLong
    if (!age) next.age = t.validation.ageEmpty
    setErrors(next)
    if (next.name) return nameRef.current?.focus()
    if (next.age || !age) return ageRef.current?.focus()

    setBusy(true)
    try {
      const user = await auth.saveChild({ name: trimmed, age })
      onDone()
      // Ребёнок сохранён — защита маршрутов отправит на главную.
      setSession(user)
    } catch (err) {
      setBusy(false)
      setError(authErrorText(t, err))
    }
  }

  const ageErrId = 'child-age-err'

  return (
    <AuthLayout onBack={cancel} top={top}>
      <Heading focus>{t.register.childTitle}</Heading>
      <form noValidate onSubmit={submit} className="flex flex-col gap-6">
        <TextField
          ref={nameRef}
          label={t.register.childName}
          autoComplete="off"
          autoCapitalize="words"
          maxLength={MAX_NAME + 10}
          value={name}
          error={errors.name}
          onChange={(e) => setName(e.target.value)}
        />

        <fieldset className="flex flex-col gap-2" aria-describedby={errors.age ? ageErrId : undefined}>
          <legend className="text-base font-semibold text-slate-700 mb-1.5">{t.register.childAge}</legend>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {CHILD_AGES.map((a, i) => (
              <label key={a} className="relative">
                <input
                  ref={i === 0 ? ageRef : undefined}
                  type="radio"
                  name="child-age"
                  value={a}
                  checked={age === a}
                  onChange={() => setAge(a)}
                  className="peer sr-only"
                />
                <span className="grid place-items-center min-h-16 rounded-2xl border-2 border-slate-200 bg-white text-lg font-bold text-slate-700 cursor-pointer transition-colors peer-checked:border-amber-500 peer-checked:bg-amber-400 peer-checked:text-amber-950 peer-checked:shadow-[0_4px_0_#d4881a] peer-focus-visible:outline-3 peer-focus-visible:outline-sky-600 peer-focus-visible:outline-offset-2">
                  {t.register.ages[a]}
                </span>
              </label>
            ))}
          </div>
          {errors.age && (
            <p id={ageErrId} className="text-sm font-semibold text-red-600">
              {errors.age}
            </p>
          )}
        </fieldset>

        <label className="flex items-start gap-3 rounded-2xl bg-white border-2 border-slate-200 p-4 cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 w-7 h-7 shrink-0 accent-amber-500 cursor-pointer"
          />
          <span className="text-base text-slate-700">{t.register.consent}</span>
        </label>
        <Link to="/privacy" className="self-start min-h-12 grid items-center px-2 rounded-xl text-sky-700 font-bold underline underline-offset-4 decoration-2">
          {t.register.privacyLink}
        </Link>

        <FormError>{error}</FormError>
        <Button type="submit" loading={busy} disabled={!consent}>
          {t.register.finish}
        </Button>
      </form>
      <Button variant="link" className="text-slate-500" onClick={cancel}>
        {t.register.cancel}
      </Button>
    </AuthLayout>
  )
}
