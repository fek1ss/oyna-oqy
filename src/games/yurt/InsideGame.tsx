import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { speak, stopSpeech } from '../../audio/audio'
import { sfx } from '../../audio/sfx'
import { Celebration } from '../../components/Celebration'
import { IconNext, IconReplay } from '../../components/Icons'
import { RoundButton } from '../../components/RoundButton'
import { phrases, randomPraise, shuffle, type Speakable } from '../../data/content'
import { useSettings } from '../../store/settings'
import { INSIDE_VIEWBOX, ITEMS, MOVABLE, Room, type InsideId, type MovableId } from './inside'
import type { Box } from './parts'
import { PlacedPart, TrayPiece, useNamer, type YurtLevelProps } from './shared'

const DROP_PAD = 26 // запас вокруг своей зоны (в единицах сцены)
const CARD_MIN_MS = 3000 // карточка видна не меньше этого, даже если звук выключен

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const inBox = (p: DOMPoint, { x, y, w, h }: Box, pad = 0) =>
  p.x >= x - pad && p.x <= x + w + pad && p.y >= y - pad && p.y <= y + h + pad

/** Уровень 2: расставить предметы внутри юрты в любом порядке. */
export function InsideGame({ replayRef, onName }: YurtLevelProps) {
  const nav = useNavigate()
  const lang = useSettings((s) => s.lang)
  const svgRef = useRef<SVGSVGElement>(null)
  const [round, setRound] = useState(0)
  const [placed, setPlaced] = useState<ReadonlySet<MovableId>>(new Set())
  const [errors, setErrors] = useState<Partial<Record<MovableId, number>>>({})
  const [held, setHeld] = useState<MovableId | null>(null) // что ребёнок держит сейчас
  const [last, setLast] = useState<MovableId | null>(null) // что брал последним
  const [tray, setTray] = useState<MovableId[]>(() => shuffle(MOVABLE))
  const [card, setCard] = useState<InsideId | null>(null)
  const [done, setDone] = useState(false)
  const complete = useRef(false) // всё расставлено
  const torShown = useRef(false) // карточку төра показываем один раз за игру
  const flow = useRef(0) // номер текущей сценки; новое действие ребёнка отменяет старую
  const namer = useNamer(onName)

  useEffect(() => {
    void speak(phrases.yurtInsideIntro)
  }, [round])
  useEffect(
    () => () => {
      flow.current++
    },
    [],
  )

  const finish = () => {
    flow.current++
    setCard(null)
    setDone(true)
    sfx.fanfare()
    void speak(phrases.yurtDone)
  }

  /** Сценка: голос → (карточка с фразой, закрывается сама) → финал, если всё расставлено. */
  const play = async (id: InsideId, words: Speakable[], withCard: boolean) => {
    const my = ++flow.current
    setCard(null)
    namer.show(ITEMS[id].voice)
    await Promise.all([speak(words), sleep(withCard && words.length ? 900 : 0)])
    if (my !== flow.current) return
    if (withCard) {
      setCard(id)
      await Promise.all([speak(ITEMS[id].fact), sleep(CARD_MIN_MS)])
      if (my !== flow.current) return
      await sleep(500)
      if (my !== flow.current) return
      setCard(null)
    }
    if (complete.current) finish()
  }

  const closeCard = () => {
    flow.current++
    stopSpeech()
    setCard(null)
    if (complete.current) finish()
  }

  replayRef.current = () => {
    if (done) return void speak(phrases.yurtDone)
    if (complete.current) return closeCard()
    flow.current++
    setCard(null)
    void speak(phrases.yurtInsideIntro)
  }

  const nameOf = (id: InsideId) => {
    const v = ITEMS[id].voice
    return v ? [v] : []
  }
  const pick = (id: MovableId) => {
    setHeld(id)
    setLast(id)
    void play(id, nameOf(id), false)
  }
  const tapPlaced = (id: InsideId) => {
    const first = id === 'tor' && !torShown.current
    if (first) torShown.current = true
    // Фраза на карточке сама начинается со слова «Төр», поэтому отдельно название не говорим.
    void play(id, first ? [] : nameOf(id), first)
  }

  const onDrop = (id: MovableId, clientX: number, clientY: number, moved: boolean): boolean => {
    if (!moved) return false // просто коснулись: название уже прозвучало
    const ctm = svgRef.current?.getScreenCTM()
    if (!ctm) return false
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
    // Запас вокруг своего места не должен залезать на чужое.
    const onOther = MOVABLE.some((o) => o !== id && inBox(pt, ITEMS[o].hit))
    if (onOther || !inBox(pt, ITEMS[id].hit, DROP_PAD)) {
      sfx.soft()
      setErrors((e) => ({ ...e, [id]: (e[id] ?? 0) + 1 }))
      return false
    }
    sfx.snap()
    const now = new Set(placed).add(id)
    setPlaced(now)
    complete.current = now.size === MOVABLE.length
    // Название уже прозвучало, когда предмет взяли: здесь только похвала и фраза.
    void play(id, [randomPraise()], true)
    return true
  }

  const restart = () => {
    flow.current++
    complete.current = false
    torShown.current = false
    namer.clear()
    setCard(null)
    setPlaced(new Set())
    setErrors({})
    setHeld(null)
    setLast(null)
    setTray(shuffle(MOVABLE))
    setDone(false)
    setRound((r) => r + 1)
  }

  // После двух ошибок место предмета мигает, пока его не поставят. Иначе светится, только пока предмет в руке.
  const stuck = last && !placed.has(last) && (errors[last] ?? 0) >= 2 ? last : null
  const glow = stuck ?? (held && !placed.has(held) ? held : null)
  const GlowSlot = glow && ITEMS[glow].Slot
  const CardArt = card && ITEMS[card].Art

  return (
    <>
      <div className="flex-1 min-h-0 flex portrait:flex-col landscape:flex-row gap-2 px-3 pb-3">
        {/* Сцена */}
        <div className="relative flex-1 min-h-0 min-w-0 grid place-items-center">
          <svg ref={svgRef} viewBox={INSIDE_VIEWBOX} className="w-full h-full max-h-full" preserveAspectRatio="xMidYMid meet">
            <Room />
            <PlacedPart id="tor" Shape={ITEMS.tor.Shape} Touch={ITEMS.tor.Touch} onTap={tapPlaced} />

            {/* пустые места */}
            <g style={{ pointerEvents: 'none' }}>
              {MOVABLE.filter((id) => !placed.has(id) && id !== glow).map((id) => {
                const { Slot } = ITEMS[id]
                return <Slot key={id} />
              })}
              {GlowSlot && (
                <g className={stuck ? 'slot-blink' : 'slot-glow'} data-hint={glow}>
                  <GlowSlot highlight />
                </g>
              )}
            </g>

            {MOVABLE.filter((id) => placed.has(id)).map((id) => (
              <g key={`${round}-${id}`}>
                <PlacedPart id={id} Shape={ITEMS[id].Shape} Touch={ITEMS[id].Touch} onTap={tapPlaced} />
                <Sparkles box={ITEMS[id].hit} />
              </g>
            ))}
          </svg>

          {/* Карточка с фразой: закрывается сама или по нажатию */}
          <AnimatePresence>
            {card && CardArt && (
              <motion.button
                key={card}
                type="button"
                data-card={card}
                onClick={closeCard}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9, pointerEvents: 'none', transition: { duration: 0.15 } }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="absolute inset-1 z-10 m-auto max-w-xl max-h-96 flex flex-col items-center justify-center gap-3 rounded-[2rem] border-8 border-amber-200 bg-[#FFFDF6] p-4 shadow-[0_8px_0_rgba(0,0,0,0.12)]"
              >
                <svg viewBox={ITEMS[card].trayBox} className="w-full h-0 flex-1 min-h-0" aria-hidden>
                  <CardArt />
                </svg>
                <span className="shrink-0 text-center text-2xl sm:text-3xl leading-snug font-extrabold text-balance">
                  {ITEMS[card].fact.label[lang]}
                </span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Лоток: 3 + 2 крупные карточки с подписями */}
        <div className="shrink-0 portrait:h-[44%] portrait:w-full landscape:w-[44%] landscape:h-full rounded-[2rem] bg-amber-100/70 p-2 pb-3 box-border">
          <div className="grid h-full w-full max-w-2xl max-h-[30rem] portrait:mx-auto landscape:m-auto landscape:max-h-[min(100%,30rem)] grid-cols-6 grid-rows-2 gap-x-2 gap-y-3">
            {tray.map((id, i) => (
              <div key={`${round}-${id}`} className={`min-h-0 min-w-0 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] ${i === 3 ? 'col-start-2 col-end-4' : 'col-span-2'}`}>
                {!placed.has(id) && (
                  <TrayPiece
                    id={id}
                    Shape={ITEMS[id].Art}
                    trayBox={ITEMS[id].trayBox}
                    caption={ITEMS[id].voice?.label[lang]}
                    onPick={pick}
                    onDrop={onDrop}
                    onRelease={() => setHeld(null)}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {done && (
        <Celebration>
          <div className="flex flex-col items-center gap-4 px-4">
            <div className="text-center text-[clamp(1.9rem,9vmin,3.5rem)] leading-tight font-black text-amber-700 text-balance">{phrases.yurtDone.label[lang]}</div>
            <div className="flex items-center gap-6">
              <RoundButton label="again" onClick={restart} size={80} color="#FFFFFF">
                <IconReplay className="w-10 h-10" />
              </RoundButton>
              <RoundButton label="next" onClick={() => nav('/yurt')} size={96} color="#6CBF4B" className="text-white">
                <IconNext className="w-14 h-14" />
              </RoundButton>
            </div>
          </div>
        </Celebration>
      )}
    </>
  )
}

/** Искорки вокруг только что поставленного предмета. Один раз, нажатиям не мешают. */
function Sparkles({ box }: { box: Box }) {
  const reduce = useReducedMotion()
  if (reduce) return null
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  return (
    <g style={{ pointerEvents: 'none' }} transform={`translate(${cx} ${cy})`}>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2
        return (
          <motion.path
            key={i}
            d="M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4 Z"
            fill={i % 2 ? '#FFC93C' : '#FFFFFF'}
            stroke="#F0A92B"
            strokeWidth="1.2"
            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
            animate={{ x: Math.cos(a) * box.w * 0.65, y: Math.sin(a) * box.h * 0.65, scale: [0, 1.3, 0], opacity: [1, 1, 0] }}
            transition={{ duration: 0.9, delay: 0.1, ease: 'easeOut' }}
          />
        )
      })}
    </g>
  )
}
