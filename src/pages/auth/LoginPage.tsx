import { useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { PHONE_DIGITS, PhoneField, toE164 } from '../../components/auth/phone'
import { AuthLayout, authErrorText, Button, Divider, FormError, GoogleButton, Heading, PasswordField } from '../../components/auth/ui'
import { useT } from '../../i18n'
import { auth } from '../../services/auth'
import { useApp } from '../../store/app'

export default function LoginPage() {
  const t = useT()
  const nav = useNavigate()
  const setSession = useApp((s) => s.setSession)
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ phone?: string; password?: string }>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<'password' | 'google' | null>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const passRef = useRef<HTMLInputElement>(null)

  // После входа защита маршрутов сама откроет главную или шаг «Ребёнок», если он не заполнен.
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const next: typeof errors = {}
    if (!phone) next.phone = t.validation.phoneEmpty
    else if (phone.length !== PHONE_DIGITS) next.phone = t.validation.phoneInvalid
    if (!password) next.password = t.validation.passwordEmpty
    setErrors(next)
    if (next.phone) return phoneRef.current?.focus()
    if (next.password) return passRef.current?.focus()

    setBusy('password')
    try {
      setSession(await auth.loginWithPassword(toE164(phone), password))
    } catch (err) {
      setBusy(null)
      setError(authErrorText(t, err))
    }
  }

  const google = async () => {
    setError('')
    setBusy('google')
    try {
      setSession(await auth.signInWithGoogle())
    } catch (err) {
      setBusy(null)
      setError(authErrorText(t, err))
    }
  }

  return (
    <AuthLayout onBack={() => nav('/welcome')}>
      <Heading>{t.login.title}</Heading>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <PhoneField
          ref={phoneRef}
          label={t.fields.phone}
          digits={phone}
          onDigits={setPhone}
          error={errors.phone}
          autoComplete="username"
        />
        <PasswordField
          ref={passRef}
          label={t.fields.password}
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button variant="link" className="self-end -mt-2" onClick={() => nav('/forgot')}>
          {t.login.forgot}
        </Button>
        <FormError>{error}</FormError>
        <Button type="submit" loading={busy === 'password'} disabled={busy !== null}>
          {t.login.submit}
        </Button>
      </form>
      <Divider />
      <GoogleButton onClick={google} loading={busy === 'google'} disabled={busy !== null} />
      <p className="flex flex-wrap items-center justify-center gap-1 text-lg text-slate-600">
        {t.login.noAccount}
        <Button variant="link" onClick={() => nav('/register')}>
          {t.login.register}
        </Button>
      </p>
    </AuthLayout>
  )
}
