import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, AuthLayout, Heading, Notice } from '../../components/auth/ui'
import { FlagKZ, FlagRU } from '../../components/Icons'
import { Mascot } from '../../components/Mascot'
import { KK_READY, useT } from '../../i18n'
import { useApp } from '../../store/app'
import type { Lang } from '../../store/settings'

const KK_NOTICE_MS = 2500

export default function LanguagePage() {
  const t = useT()
  const nav = useNavigate()
  const setLanguage = useApp((s) => s.setLanguage)
  const [kkNotice, setKkNotice] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const next = () => nav('/onboarding')

  const choose = (lang: Lang) => {
    setLanguage(lang)
    if (lang === 'kk' && !KK_READY) {
      // Казахский интерфейс ещё не готов: мягко предупреждаем и идём дальше на русском.
      setKkNotice(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(next, KK_NOTICE_MS)
      return
    }
    next()
  }

  const options: { id: Lang; name: string; Flag: typeof FlagKZ }[] = [
    { id: 'kk', name: t.language.kk, Flag: FlagKZ },
    { id: 'ru', name: t.language.ru, Flag: FlagRU },
  ]

  return (
    <AuthLayout>
      <div className="flex justify-center">
        <Mascot size={128} />
      </div>
      <Heading sub={t.language.subtitle}>{t.language.title}</Heading>
      <div className="flex flex-col gap-4">
        {options.map(({ id, name, Flag }) => (
          <Button key={id} variant="secondary" lang={id} className="min-h-20 text-2xl justify-start px-6" onClick={() => choose(id)}>
            <Flag className="w-14 h-auto rounded-md" />
            {name}
          </Button>
        ))}
      </div>
      <Notice>{kkNotice && t.language.kkSoon}</Notice>
      {kkNotice && <Button onClick={next}>{t.common.continue}</Button>}
    </AuthLayout>
  )
}
