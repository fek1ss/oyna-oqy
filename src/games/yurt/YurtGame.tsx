import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { speak } from '../../audio/audio'
import { sfx } from '../../audio/sfx'
import { Celebration } from '../../components/Celebration'
import { IconFelt, IconHome, IconReplay } from '../../components/Icons'
import { RoundButton } from '../../components/RoundButton'
import { useFitGrid } from '../../components/useFitGrid'
import { findItem, phrases, shuffle, type Speakable } from '../../data/content'
import { DRAW_ORDER, GROUND_Y, ORDER, PARTS, VIEWBOX, type PartId } from './parts'
import { CELEBRATE_MS, PlacedPart, TrayPiece, useNamer, type YurtLevelProps } from './shared'

const DROP_PAD = 36 // запас вокруг цели (в единицах сцены): малышам трудно попасть точно

// Есік есть только в этой игре: в content.json он появился бы ещё в карточках и «Найди пару».
const ESIK: Speakable = {
  audio: { kk: '/assets/audio/kk/esik.mp3', ru: '/assets/audio/ru/esik.mp3' },
  label: { kk: 'есік', ru: 'дверь' },
}
const partVoice = (id: PartId): Speakable | undefined => (id === 'esik' ? ESIK : findItem(id))

export function YurtGame({ replayRef, onName }: YurtLevelProps) {
  const nav = useNavigate()
  const svgRef = useRef<SVGSVGElement>(null)
  const [round, setRound] = useState(0)
  const [step, setStep] = useState(0) // сколько частей уже собрано
  const [errors, setErrors] = useState(0) // ошибок на текущем шаге
  const [tray, setTray] = useState<PartId[]>(() => shuffle(ORDER))
  const [done, setDone] = useState(false)
  const [celebrating, setCelebrating] = useState(false)
  const [seeThrough, setSeeThrough] = useState(false) // войлок полупрозрачный
  const timers = useRef<number[]>([])
  const namer = useNamer(onName)
  const { ref: trayRef, fit } = useFitGrid<HTMLDivElement>(ORDER.length, 12, 170)

  const next = ORDER[step] as PartId | undefined
  const placed = new Set(ORDER.slice(0, step))

  replayRef.current = () => void speak(done ? phrases.yurtDone : phrases.yurtIntro)
  useEffect(() => {
    void speak(phrases.yurtIntro)
  }, [round])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  /** Назвать часть: голосом и надписью сверху. */
  const sayName = (id: PartId) => namer.say(partVoice(id))

  /** Возвращает true, если часть встала на место. */
  const onDrop = (id: PartId, clientX: number, clientY: number, moved: boolean): boolean => {
    if (!moved) return false // просто коснулись: название уже прозвучало при нажатии
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm || !next) return false
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
    const { x, y, w, h } = PARTS[next].hit
    const inside = pt.x >= x - DROP_PAD && pt.x <= x + w + DROP_PAD && pt.y >= y - DROP_PAD && pt.y <= y + h + DROP_PAD

    if (id === next && inside) {
      sfx.snap()
      setErrors(0)
      const s = step + 1
      setStep(s)
      if (s === ORDER.length) {
        timers.current.push(
          window.setTimeout(() => {
            setDone(true)
            setCelebrating(true)
            sfx.fanfare()
            void speak(phrases.yurtDone)
          }, 900),
          window.setTimeout(() => setCelebrating(false), 900 + CELEBRATE_MS),
        )
      }
      return true
    }
    // Ошибка: часть мягко вернётся в лоток, подсветка станет заметнее.
    sfx.soft()
    setErrors((e) => e + 1)
    return false
  }

  const restart = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    namer.clear()
    setStep(0)
    setErrors(0)
    setTray(shuffle(ORDER))
    setDone(false)
    setCelebrating(false)
    setSeeThrough(false)
    setRound((r) => r + 1)
  }

  return (
    <>
      <div className="flex-1 min-h-0 flex portrait:flex-col landscape:flex-row gap-2 px-3 pb-3">
        {/* Сцена */}
        <div className="flex-1 min-h-0 min-w-0 grid place-items-center">
          <svg ref={svgRef} viewBox={VIEWBOX} className="w-full h-full max-h-full" preserveAspectRatio="xMidYMid meet">
            {/* солнце, трава, земля */}
            <circle cx="350" cy="50" r="26" fill="#FFD25A" />
            <ellipse cx="200" cy={GROUND_Y + 10} rx="196" ry="20" fill="#9FD67F" />
            <line x1="20" y1={GROUND_Y} x2="380" y2={GROUND_Y} stroke="#6CA24F" strokeWidth="5" strokeLinecap="round" />

            {/* пустые места */}
            {ORDER.filter((id) => !placed.has(id) && id !== next).map((id) => {
              const { Slot } = PARTS[id]
              return <Slot key={id} />
            })}

            {/* собранные части */}
            {DRAW_ORDER.filter((id) => placed.has(id)).map((id) => (
              <PlacedPart
                key={`${round}-${id}`}
                id={id}
                Shape={PARTS[id].Shape}
                Touch={PARTS[id].Touch}
                ghost={id === 'kiiz' && seeThrough} // прозрачный войлок пропускает нажатия к кереге и уық
                onTap={sayName}
              />
            ))}

            {/* подсветка следующего места — поверх всего */}
            {next &&
              (() => {
                const { Slot } = PARTS[next]
                return (
                  <g
                    className={errors >= 2 ? 'slot-blink' : 'slot-next'}
                    style={{ pointerEvents: 'none', filter: 'drop-shadow(0 0 6px #FFC93C)' }}
                  >
                    <Slot highlight />
                  </g>
                )
              })()}
          </svg>
        </div>

        {/* Лоток с частями */}
        <div
          ref={trayRef}
          className="shrink-0 portrait:h-[30%] portrait:w-full landscape:w-[34%] landscape:h-full rounded-[2rem] bg-amber-100/70 p-2 box-border"
        >
          {done && (
            <div className="h-full flex portrait:flex-row landscape:flex-col items-center justify-center gap-6">
              <RoundButton
                label={seeThrough ? 'show felt' : 'see through felt'}
                onClick={() => setSeeThrough((v) => !v)}
                size={96}
                color={seeThrough ? '#FFC93C' : '#FFFFFF'}
              >
                <IconFelt open={!seeThrough} className="w-16 h-16" />
              </RoundButton>
              <RoundButton label="again" onClick={restart} size={96} color="#6CBF4B" className="text-white">
                <IconReplay className="w-12 h-12" />
              </RoundButton>
            </div>
          )}
          {!done && fit.size > 0 && (
            <div
              className="grid h-full content-center justify-center"
              style={{ gridTemplateColumns: `repeat(${fit.cols}, ${fit.size}px)`, gridAutoRows: fit.size, gap: 12 }}
            >
              {tray.map((id) =>
                placed.has(id) ? (
                  <div key={`${round}-${id}`} />
                ) : (
                  <TrayPiece
                    key={`${round}-${id}`}
                    id={id}
                    Shape={PARTS[id].Shape}
                    trayBox={PARTS[id].trayBox}
                    onPick={sayName}
                    onDrop={onDrop}
                  />
                ),
              )}
            </div>
          )}
        </div>
      </div>

      {celebrating && (
        <Celebration>
          <RoundButton label="again" onClick={restart} size={96} color="#6CBF4B" className="text-white">
            <IconReplay className="w-12 h-12" />
          </RoundButton>
          <RoundButton label="home" onClick={() => nav('/')} size={96} color="#4FA3E0" className="text-white">
            <IconHome className="w-12 h-12" />
          </RoundButton>
        </Celebration>
      )}
    </>
  )
}
