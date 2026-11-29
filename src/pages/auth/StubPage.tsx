import { useNavigate } from 'react-router'
import { AuthLayout, Heading } from '../../components/auth/ui'
import { useT } from '../../i18n'

/** Заглушка «Скоро» для ещё не готовых страниц (политика, восстановление пароля). */
export default function StubPage({ kind }: { kind: 'privacy' | 'forgot' }) {
  const t = useT()
  const nav = useNavigate()
  // Пришли по ссылке внутри приложения — возвращаемся назад, открыли напрямую — на приветствие.
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? nav(-1) : nav('/welcome'))
  return (
    <AuthLayout onBack={back}>
      <Heading sub={t.stub.text}>{kind === 'privacy' ? t.stub.privacyTitle : t.stub.forgotTitle}</Heading>
    </AuthLayout>
  )
}
