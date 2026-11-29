// Общие элементы экранов для родителя: каркас, кнопки, поля, ошибки.
import { motion } from 'framer-motion'
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { fmt, useT, type Dict } from '../../i18n'
import { AuthError } from '../../services/auth'
import { IconBack } from '../Icons'
import { RoundButton } from '../RoundButton'

/** Прокручиваемый экран с колонкой до 28rem по центру. */
export function AuthLayout({ children, onBack, top }: { children: ReactNode; onBack?: () => void; top?: ReactNode }) {
  const t = useT()
  return (
    <div className="screen auth-screen">
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col gap-5 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-6">
        {(onBack || top) && (
          <div className="flex items-center justify-between gap-3 min-h-16">
            {onBack ? (
              <RoundButton label={t.common.back} onClick={onBack} size={64}>
                <IconBack className="w-8 h-8" />
              </RoundButton>
            ) : (
              <span />
            )}
            {top}
          </div>
        )}
        <div className="flex-1 flex flex-col gap-5 sm:justify-center">{children}</div>
      </div>
    </div>
  )
}

type ButtonProps = ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'link'
  loading?: boolean
}

export function Button({ variant = 'primary', loading, disabled, className = '', children, ...rest }: ButtonProps) {
  const t = useT()
  const styles = {
    primary:
      'min-h-16 w-full rounded-3xl bg-amber-400 text-amber-950 shadow-[0_6px_0_#d4881a] active:translate-y-1 active:shadow-[0_2px_0_#d4881a]',
    secondary:
      'min-h-16 w-full rounded-3xl bg-white text-slate-700 border-2 border-slate-200 shadow-[0_6px_0_rgba(0,0,0,0.08)] active:translate-y-1 active:shadow-none',
    link: 'min-h-12 px-2 rounded-xl text-sky-700 underline underline-offset-4 decoration-2',
  }[variant]
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-3 text-lg font-bold transition disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0 ${styles} ${className}`}
      {...rest}
    >
      {loading ? t.common.wait : children}
    </button>
  )
}

export function GoogleButton(props: Omit<ButtonProps, 'variant' | 'children'>) {
  const t = useT()
  return (
    <Button variant="secondary" {...props}>
      <svg viewBox="0 0 48 48" className="w-7 h-7" aria-hidden>
        <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.8 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.4 5.7c4.3-4 6.9-9.9 6.9-17.2z" />
        <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.8-6.1z" />
        <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6.1C6.6 42.6 14.6 48 24 48z" />
      </svg>
      {t.fields.google}
    </Button>
  )
}

type FieldProps = ComponentProps<'input'> & {
  label: string
  error?: string
  hint?: string
  right?: ReactNode
  inputClassName?: string
}

/** Поле с подписью; подсказка и ошибка связаны с полем через aria-describedby. */
export function TextField({ label, error, hint, right, inputClassName = '', id, ...rest }: FieldProps) {
  const auto = useId()
  const fieldId = id ?? auto
  const hintId = `${fieldId}-hint`
  const errId = `${fieldId}-err`
  const describedBy = [hint && hintId, error && errId].filter(Boolean).join(' ') || undefined
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-base font-semibold text-slate-700">
        {label}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full min-h-16 rounded-2xl border-2 bg-white px-4 text-xl text-slate-800 placeholder:text-slate-300 outline-none transition-colors focus:border-sky-500 ${
            error ? 'border-red-400' : 'border-slate-200'
          } ${right ? 'pr-16' : ''} ${inputClassName}`}
          {...rest}
        />
        {right && <div className="absolute inset-y-0 right-1 flex items-center">{right}</div>}
      </div>
      {hint && (
        <p id={hintId} className="text-sm text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="text-sm font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}

const EyeIcon = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 48 48" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden>
    <path d="M4 24 Q24 6 44 24 Q24 42 4 24 Z" />
    <circle cx="24" cy="24" r="6" />
    {!open && <path d="M8 40 L40 8" />}
  </svg>
)

export function PasswordField(props: Omit<FieldProps, 'type' | 'right'>) {
  const t = useT()
  const [show, setShow] = useState(false)
  return (
    <TextField
      {...props}
      type={show ? 'text' : 'password'}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      right={
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? t.fields.hidePassword : t.fields.showPassword}
          aria-pressed={show}
          className="grid place-items-center w-14 h-14 rounded-xl text-slate-500"
        >
          <EyeIcon open={!show} />
        </button>
      }
    />
  )
}

/** Сообщение об ошибке формы (не поля): объявляется скринридером сразу. */
export function FormError({ children }: { children?: ReactNode }) {
  return (
    <div role="alert" aria-live="assertive">
      {children && <p className="rounded-2xl bg-red-50 border-2 border-red-200 text-red-700 font-semibold p-4">{children}</p>}
    </div>
  )
}

/** Заголовок экрана. focus — перевести на него фокус при появлении (смена шага формы). */
export function Heading({ children, sub, focus }: { children: ReactNode; sub?: ReactNode; focus?: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focus) ref.current?.focus()
  }, [focus])
  return (
    <div className="flex flex-col gap-2">
      <h1 ref={ref} tabIndex={focus ? -1 : undefined} className="text-3xl font-black text-slate-800 leading-tight outline-none">
        {children}
      </h1>
      {sub && <p className="text-lg text-slate-600">{sub}</p>}
    </div>
  )
}

export function Divider() {
  const t = useT()
  return (
    <div className="flex items-center gap-3 text-slate-400" aria-hidden>
      <span className="h-0.5 flex-1 bg-slate-200 rounded" />
      {t.common.or}
      <span className="h-0.5 flex-1 bg-slate-200 rounded" />
    </div>
  )
}

/** Мягкое информационное сообщение (не ошибка). */
export function Notice({ children }: { children?: ReactNode }) {
  return (
    <div role="status" aria-live="polite">
      {children && (
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-sky-50 border-2 border-sky-200 text-sky-800 font-semibold p-4"
        >
          {children}
        </motion.p>
      )}
    </div>
  )
}

/** Текст ошибки AuthService дружелюбным языком. */
export function authErrorText(t: Dict, e: unknown): string {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return t.errors.network
  if (e instanceof AuthError) {
    if (e.code === 'invalid_code') return fmt(t.errors.invalid_code, { n: e.attemptsLeft ?? 0 })
    return t.errors[e.code]
  }
  return t.errors.unknown
}
