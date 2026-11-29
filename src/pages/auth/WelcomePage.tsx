import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { AuthLayout, Button } from '../../components/auth/ui'
import { Mascot } from '../../components/Mascot'
import { useT } from '../../i18n'
import { useApp } from '../../store/app'

export default function WelcomePage() {
  const t = useT()
  const nav = useNavigate()
  const setFirstLaunchDone = useApp((s) => s.setFirstLaunchDone)

  // Дошли до приветствия — выбор языка и онбординг больше не показываем.
  useEffect(() => setFirstLaunchDone(), [setFirstLaunchDone])

  return (
    <AuthLayout>
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
        <Mascot size="min(44vmin, 200px)" />
        <h1 className="text-5xl font-black tracking-tight text-amber-600 drop-shadow-sm">{t.welcome.title}</h1>
        <p className="text-lg text-slate-600">{t.welcome.subtitle}</p>
      </div>
      <div className="flex flex-col gap-3">
        <Button onClick={() => nav('/register')}>{t.welcome.register}</Button>
        <Button variant="link" onClick={() => nav('/login')}>
          {t.welcome.login}
        </Button>
      </div>
    </AuthLayout>
  )
}
