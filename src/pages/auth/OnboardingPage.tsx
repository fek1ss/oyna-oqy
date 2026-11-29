import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import { useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { ONBOARDING_ILLUSTRATIONS } from '../../components/auth/Illustrations'
import { AuthLayout, Button } from '../../components/auth/ui'
import { fmt, useT } from '../../i18n'

const SWIPE_PX = 60

const variants = {
  enter: (dir: number) => ({ x: dir * 80, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir * -80, opacity: 0 }),
}

export default function OnboardingPage() {
  const t = useT()
  const nav = useNavigate()
  const slides = t.onboarding.slides
  const [[index, dir], setState] = useState<[number, number]>([0, 0])

  const finish = () => nav('/welcome')
  const go = (n: number) => {
    if (n >= slides.length) return finish()
    if (n < 0 || n === index) return
    setState([n, n > index ? 1 : -1])
  }

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE_PX || info.velocity.x < -500) go(index + 1)
    else if (info.offset.x > SWIPE_PX || info.velocity.x > 500) go(index - 1)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(index + 1)
    if (e.key === 'ArrowLeft') go(index - 1)
  }

  const slide = slides[index]
  const Ill = ONBOARDING_ILLUSTRATIONS[index]

  return (
    <AuthLayout
      top={
        <Button variant="link" className="no-underline text-slate-500" onClick={finish}>
          {t.common.skip}
        </Button>
      }
    >
      <section
        aria-roledescription="carousel"
        aria-label={t.onboarding.label}
        className="flex-1 flex flex-col gap-2 overflow-x-clip"
        onKeyDown={onKeyDown}
      >
        <div aria-live="polite" className="relative flex-1">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={index}
              role="group"
              aria-roledescription="slide"
              aria-label={fmt(t.onboarding.slideOf, { n: index + 1, total: slides.length })}
              custom={dir}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.25 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.5}
              onDragEnd={onDragEnd}
              className="flex flex-col items-center text-center gap-3 cursor-grab active:cursor-grabbing"
            >
              <Ill className="w-full max-w-[18rem] h-auto max-h-[30dvh] pointer-events-none" />
              <h1 className="text-2xl sm:text-3xl font-black text-slate-800 leading-tight">{slide.title}</h1>
              <p className="text-lg text-slate-600 max-w-sm">{slide.text}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex justify-center">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={fmt(t.onboarding.goTo, { n: i + 1 })}
              aria-current={i === index ? 'step' : undefined}
              onClick={() => go(i)}
              className="grid place-items-center w-12 h-12 rounded-full"
            >
              <span
                className={`block h-3 rounded-full transition-all ${i === index ? 'w-8 bg-amber-500' : 'w-3 bg-slate-300'}`}
              />
            </button>
          ))}
        </div>
      </section>

      <Button onClick={() => go(index + 1)}>{t.common.next}</Button>
    </AuthLayout>
  )
}
