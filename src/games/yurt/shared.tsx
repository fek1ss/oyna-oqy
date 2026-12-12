// Общее для уровней юрты: карточка в лотке, предмет на сцене, название сверху.
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState, type ComponentType, type MutableRefObject, type PointerEvent as RPointerEvent } from 'react'
import { speak } from '../../audio/audio'
import type { Speakable } from '../../data/content'
import { useSettings } from '../../store/settings'

const MOVE_THRESHOLD = 14 // пикселей; меньше — это касание, а не перетаскивание
const NAME_MS = 2500 // сколько название видно сверху
export const CELEBRATE_MS = 4000 // потом праздник уходит, и юрту можно рассматривать

export interface YurtLevelProps {
  replayRef: MutableRefObject<() => void>
  /** Показать название сверху (null — убрать). */
  onName: (name: string | null) => void
}

/** Назвать предмет: голосом и надписью сверху. */
export function useNamer(onName: (name: string | null) => void) {
  const timer = useRef<number | undefined>(undefined)
  const lang = useSettings((s) => s.lang)
  useEffect(() => () => clearTimeout(timer.current), [])
  /** Только надпись, без голоса. */
  const show = (v: Speakable | undefined) => {
    if (!v) return
    onName(v.label[lang])
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => onName(null), NAME_MS)
  }
  return {
    show,
    say: (v: Speakable | undefined) => {
      if (!v) return
      void speak(v)
      show(v)
    },
    clear: () => {
      clearTimeout(timer.current)
      onName(null)
    },
  }
}

interface PlacedProps<Id extends string> {
  id: Id
  Shape: ComponentType
  /** Невидимая сплошная зона нажатия. */
  Touch: ComponentType
  /** Полупрозрачный и пропускает нажатия сквозь себя. */
  ghost?: boolean
  onTap: (id: Id) => void
}

/** Предмет, уже стоящий на сцене: по нажатию подпрыгивает и называет себя. */
export function PlacedPart<Id extends string>({ id, Shape, Touch, ghost = false, onTap }: PlacedProps<Id>) {
  const inner = useRef<SVGGElement>(null)
  const reduce = useReducedMotion()
  const tap = () => {
    onTap(id)
    if (inner.current && !reduce) void animate(inner.current, { scale: [1, 1.07, 1] }, { duration: 0.35 })
  }
  return (
    <motion.g
      initial={{ opacity: 0, scale: 1.12 }}
      animate={{ opacity: ghost ? 0.25 : 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 18 }}
      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
    >
      {/* Обычный <g>: motion.g не обновляет pointer-events. */}
      <g role="button" aria-label={id} onClick={tap} style={{ cursor: 'pointer', pointerEvents: ghost ? 'none' : 'auto' }}>
        <motion.g ref={inner} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
          <Shape />
        </motion.g>
        {!ghost && <Touch />}
      </g>
    </motion.g>
  )
}

interface TrayProps<Id extends string> {
  id: Id
  Shape: ComponentType
  /** Как показывать предмет в лотке (обрезка сцены). */
  trayBox: string
  onPick: (id: Id) => void
  /** Возвращает true, если предмет встал на место. */
  onDrop: (id: Id, x: number, y: number, moved: boolean) => boolean
  /** Предмет отпустили (в любом случае, даже если жест прервала система). */
  onRelease?: () => void
  /** Подпись под картинкой. */
  caption?: string
}

/** Предмет в лотке. Перетаскивание на Pointer Events — одинаково мышью и пальцем. */
export function TrayPiece<Id extends string>({ id, Shape, trayBox, onPick, onDrop, onRelease, caption }: TrayProps<Id>) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const start = useRef<{ x: number; y: number; pid: number } | null>(null)
  const [dragging, setDragging] = useState(false)

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (start.current) return // второй палец игнорируем
    e.currentTarget.setPointerCapture(e.pointerId)
    // Схватили на лету, пока предмет возвращался: останавливаем возврат, иначе он вырывается из рук.
    x.stop()
    y.stop()
    start.current = { x: e.clientX - x.get(), y: e.clientY - y.get(), pid: e.pointerId }
    setDragging(true)
    onPick(id)
  }
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    if (!start.current || e.pointerId !== start.current.pid) return
    x.set(e.clientX - start.current.x)
    y.set(e.clientY - start.current.y)
  }
  const up = (e: RPointerEvent<HTMLDivElement>, cancelled = false) => {
    if (!start.current || e.pointerId !== start.current.pid) return
    start.current = null
    const moved = Math.hypot(x.get(), y.get()) > MOVE_THRESHOLD
    const ok = !cancelled && onDrop(id, e.clientX, e.clientY, moved)
    if (!ok) {
      // мягко возвращаемся на место
      void animate(x, 0, { type: 'spring', stiffness: 220, damping: 20 })
      void animate(y, 0, { type: 'spring', stiffness: 220, damping: 20 })
    }
    setDragging(false)
    onRelease?.()
  }

  return (
    <motion.div
      role="button"
      aria-label={id}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => up(e)}
      onPointerCancel={(e) => up(e, true)}
      className="relative rounded-[1.5rem] bg-white shadow-[0_6px_0_rgba(0,0,0,0.12)] @container flex flex-col items-center justify-center p-2 touch-none cursor-grab"
      style={{ x, y, zIndex: dragging ? 50 : 1 }}
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: dragging ? 1.12 : 1, opacity: 1 }}
    >
      <svg viewBox={trayBox} className="w-full h-0 flex-1 min-h-0 pointer-events-none" preserveAspectRatio="xMidYMid meet">
        <Shape />
      </svg>
      {caption && <div className="shrink-0 whitespace-nowrap text-[clamp(0.8rem,22cqw,1.9rem)] leading-tight font-extrabold pointer-events-none">{caption}</div>}
    </motion.div>
  )
}
