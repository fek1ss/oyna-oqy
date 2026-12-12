import { AnimatePresence, motion } from 'framer-motion'
import { useRef, useState } from 'react'
import { TopBar } from '../components/TopBar'
import { InsideGame } from '../games/yurt/InsideGame'
import { YurtGame } from '../games/yurt/YurtGame'

/** Уровень 1 — собрать юрту, уровень 2 — обустроить внутри. */
export default function YurtPage({ level }: { level: 1 | 2 }) {
  const Game = level === 1 ? YurtGame : InsideGame
  const replayRef = useRef<() => void>(() => {})
  const [name, setName] = useState<string | null>(null)
  return (
    <div className="screen bg-gradient-to-b from-sky-100 to-[var(--bg)]">
      <TopBar back="/yurt" onMascot={() => replayRef.current()}>
        <div aria-live="polite">
          <AnimatePresence mode="wait">
            {name && (
              <motion.div
                key={name}
                initial={{ opacity: 0, y: -16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.15 }}
                className="rounded-full bg-white px-5 py-2 text-3xl font-extrabold whitespace-nowrap shadow-[0_6px_0_rgba(0,0,0,0.12)]"
              >
                {name}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </TopBar>
      <Game replayRef={replayRef} onName={setName} />
    </div>
  )
}
