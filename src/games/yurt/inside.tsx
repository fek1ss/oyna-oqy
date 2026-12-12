// Уровень 2: юрта изнутри, вид с порога на төр. Сцена 400×340.
import type { ReactElement } from 'react'
import { findItem, type Speakable } from '../../data/content'
import { touch, type Box } from './parts'

export type MovableId = 'sandyq' | 'dombyra' | 'besik' | 'kebezhe' | 'oshaq'
export type InsideId = 'tor' | MovableId

/** Что лежит в лотке. Порядок — от дальней стены к зрителю, в нём же предметы рисуются. */
export const MOVABLE: MovableId[] = ['sandyq', 'dombyra', 'kebezhe', 'besik', 'oshaq']

const WOOD = '#CF9048'
const WOOD_L = '#E8B873'
const WOOD_M = '#A86C2E'
const WOOD_D = '#6B3F14'
const RED = '#D4483A'
const RED_D = '#7E241C'
const GOLD = '#F2BE45'
const CREAM = '#FFF3DC'

export const INSIDE_VIEWBOX = '0 0 400 340'

// ---------- Фон: вид с порога. Приглушённый, чтобы предметы читались ----------

const WALL_TOP = 'M0 72 Q200 108 400 72'
const FLOOR_LINE = 'Q200 198 0 214' // край пола у стены, справа налево
const WALL = `${WALL_TOP} V214 ${FLOOR_LINE} Z`
const LATTICE = Array.from({ length: 34 }, (_, i) => -150 + i * 21)
  .map((x) => `M${x} 60 L${x + 120} 220 M${x + 120} 60 L${x} 220`)
  .join(' ')
// Уықи: от верха кереге к шаңыраку, слегка выгнуты, как купол.
const POLES = Array.from({ length: 17 }, (_, i) => {
  const t = i / 16
  const x = -60 + 520 * t
  const y = 72 + 72 * Math.max(0, (x / 400) * (1 - x / 400))
  const tx = 200 + (x - 200) * 0.17
  return `M${x.toFixed(1)} ${y.toFixed(1)} Q${(200 + (x - 200) * 0.72).toFixed(1)} 26 ${tx.toFixed(1)} 12`
}).join(' ')

export function Room() {
  return (
    <g style={{ pointerEvents: 'none' }} clipPath="url(#inside-frame)" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <clipPath id="inside-frame">
          <rect width="400" height="340" rx="20" />
        </clipPath>
        <clipPath id="inside-wall">
          <path d={WALL} />
        </clipPath>
        <radialGradient id="inside-shadow">
          <stop offset="0.45" stopColor="#3A1A0A" stopOpacity="0.42" />
          <stop offset="1" stopColor="#3A1A0A" stopOpacity="0" />
        </radialGradient>
        {/* Силуэты делаем из самих рисунков: перекрашиваем предмет в один цвет. */}
        <filter id="inside-ghost" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 0.97  0 0 0 0 0.9  0 0 0 0.55 0" />
        </filter>
        <filter id="inside-glow" x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" values="0 0 0 0 1  0 0 0 0 0.86  0 0 0 0 0.42  0 0 0 0.95 0" result="gold" />
          <feGaussianBlur in="gold" stdDeviation="6" result="halo" />
          <feMerge>
            <feMergeNode in="halo" />
            <feMergeNode in="halo" />
            <feMergeNode in="gold" />
          </feMerge>
        </filter>
      </defs>

      {/* купол */}
      <rect width="400" height="340" fill="#EED3A8" />
      <path d={POLES} fill="none" stroke="#B87A62" strokeWidth="5" />
      <ellipse cx="200" cy="7" rx="46" ry="13" fill="#FBF0DA" stroke="#9A5444" strokeWidth="7" />

      {/* кереге */}
      <path d={WALL} fill="#E9C999" />
      <path d={LATTICE} clipPath="url(#inside-wall)" stroke="#D3A873" strokeWidth="4" fill="none" />
      {/* бордовая лента по верху стены */}
      <path d={WALL_TOP} fill="none" stroke="#9A4A40" strokeWidth="11" strokeLinecap="butt" />
      <path d={WALL_TOP} fill="none" stroke="#DDAE68" strokeWidth="3" strokeDasharray="7 8" strokeLinecap="butt" />

      {/* пол и текемет */}
      <path d={`M400 214 ${FLOOR_LINE} V340 H400 Z`} fill="#CFA06A" />
      <path d="M0 214 Q200 198 400 214" fill="none" stroke="#A97743" strokeWidth="4" />
      <ellipse cx="200" cy="283" rx="188" ry="50" fill="#A65C4D" />
      <ellipse cx="200" cy="283" rx="174" ry="43" fill="#DDAE74" />
      <ellipse cx="200" cy="283" rx="164" ry="38" fill="#B96F5C" />
    </g>
  )
}

// ---------- Предметы: одна проекция, спереди и чуть сверху ----------
// Мир: x вправо, y к зрителю, z вверх. Начало координат — середина основания предмета.

type P2 = readonly [number, number]
const proj = (x: number, y: number, z: number): P2 => [x, y * 0.32 - z * 0.95]
const str = (p: P2) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`
const poly = (ps: P2[]) => `M${ps.map(str).join(' L')} Z`
const line = (ps: P2[]) => `M${ps.map(str).join(' L')}`

/** Предмет, повёрнутый лицом под углом face: 90° — прямо на зрителя, больше — влево, к очагу. */
function frame(face: number) {
  const a = (face * Math.PI) / 180
  const n = [Math.cos(a), Math.sin(a)]
  const u = [Math.sin(a), -Math.cos(a)]
  /** along — вдоль лицевой стороны, out — вперёд от стены, z — высота. */
  return (along: number, out: number, z: number) => proj(u[0] * along + n[0] * out, u[1] * along + n[1] * out, z)
}
type Frame = ReturnType<typeof frame>

/** Видимые грани ящика: лицо, правый бок, крышка. */
const boxFaces = (f: Frame, w: number, d: number, z0: number, z1: number) => ({
  front: poly([f(-w, d, z0), f(w, d, z0), f(w, d, z1), f(-w, d, z1)]),
  side: poly([f(w, d, z0), f(w, -d, z0), f(w, -d, z1), f(w, d, z1)]),
  top: poly([f(-w, d, z1), f(w, d, z1), f(w, -d, z1), f(-w, -d, z1)]),
})
const atWall = frame(90)
const turned = frame(114)

/** Төр: тұскиіз на дальней стене, низ почти у пола. */
const Tor = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <rect x="118" y="102" width="164" height="98" rx="4" fill="#8C2F3A" stroke="#5E1B25" strokeWidth="4" />
    <rect x="127" y="111" width="146" height="80" rx="3" fill="none" stroke="#DFA349" strokeWidth="5" />
    {/* қошқар мүйіз */}
    <path
      d="M170 172 V144 M170 150 C168 126 142 126 142 142 C142 155 158 155 157 143 M170 150 C172 126 198 126 198 142 C198 155 182 155 183 143"
      fill="none"
      stroke="#F3D9A4"
      strokeWidth="6"
    />
  </g>
)

/** Висит на тұскиізе: гриф вверх, петля на гвоздике. */
const Dombyra = () => (
  <g strokeLinecap="round">
    <path d="M0 -50 L-6 -58 L0 -63 L6 -58 Z" fill="none" stroke={GOLD} strokeWidth="3" strokeLinejoin="round" />
    <path d="M-12 -44 H12 M-12 -35 H12" stroke={WOOD_D} strokeWidth="5" />
    <rect x="-6" y="-52" width="12" height="66" rx="4" fill={WOOD_M} stroke={WOOD_D} strokeWidth="2.5" />
    <path d="M0 2 C19 6 28 24 26 40 C24 56 14 64 0 64 C-14 64 -24 56 -26 40 C-28 24 -19 6 0 2 Z" fill={WOOD_L} stroke={WOOD_D} strokeWidth="5" />
    <circle cy="32" r="6" fill={WOOD_D} />
    <path d="M-2 -46 V52 M2 -46 V52" stroke={CREAM} strokeWidth="1.8" />
    <path d="M-9 53 H9" stroke={WOOD_D} strokeWidth="5" />
  </g>
)

// Стопка сложенных одеял: [половина ширины, низ, верх, цвет]
const BLANKETS: [number, number, number, string][] = [
  [39, 44, 54, '#5E9C94'],
  [37, 54, 64, '#EBC27A'],
  [38, 64, 74, '#B5525C'],
  [35, 74, 83, '#F4E3C3'],
]
const SANDYQ = { w: 46, d: 15, h: 43 }
/** Сундук со стопкой сложенных одеял. */
function Sandyq() {
  const { w, d, h } = SANDYQ
  const f = atWall
  const b = boxFaces(f, w, d, 0, h)
  return (
    <g stroke={RED_D} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d={b.top} fill="#E8705F" />
      <path d={b.front} fill={RED} />
      <path d={line([f(-w, d, h * 0.68), f(w, d, h * 0.68)])} />
      {[-30, 30].map((x) => (
        <path key={x} d={line([f(x, d, 2), f(x, d, h - 1)])} stroke={GOLD} strokeWidth="7" strokeLinecap="butt" />
      ))}
      <path d={b.front} fill="none" />
      <path d={poly([f(-8, d, h * 0.44), f(8, d, h * 0.44), f(8, d, h * 0.86), f(-8, d, h * 0.86)])} fill={GOLD} strokeWidth="2.5" />
      {BLANKETS.map(([bw, z0, z1, fill]) => {
        const [x, y] = f(-bw, 6, z1)
        return (
          <g key={z0} strokeWidth="2.5" stroke="#6B3327">
            <rect x={x} y={y} width={bw * 2} height={(z1 - z0) * 0.95} rx="4.5" fill={fill} />
            <path d={`M${x + 7} ${y + 5} H${x + bw * 2 - 1}`} strokeWidth="1.6" opacity="0.55" />
          </g>
        )
      })}
    </g>
  )
}

const KEBEZHE = { w: 44, d: 15, leg: 9, h: 62 }
/** Резной деревянный ларь на ножках. */
function Kebezhe() {
  const { w, d, leg, h } = KEBEZHE
  const f = atWall
  const b = boxFaces(f, w, d, leg, h)
  const mid = (leg + h) / 2
  const panel = (x0: number, x1: number) => poly([f(x0, d, leg + 7), f(x1, d, leg + 7), f(x1, d, h - 7), f(x0, d, h - 7)])
  const gem = (x: number) => poly([f(x, d, leg + 12), f(x + 10, d, mid), f(x, d, h - 12), f(x - 10, d, mid)])
  return (
    <g stroke={WOOD_D} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
      <path d={[-w + 7, w - 7].map((x) => line([f(x, d - 2, leg), f(x, d - 2, 2)])).join(' ')} strokeWidth="9" />
      <path d={b.front} fill={WOOD} />
      <path d={b.top} fill={WOOD_L} />
      <path d={`${panel(-w + 6, -3)} ${panel(3, w - 6)}`} fill="#F3D09A" strokeWidth="2.5" />
      <path d={`${gem(-20.5)} ${gem(20.5)}`} fill="#5C8F62" strokeWidth="2" />
    </g>
  )
}

const BESIK = { w: 50, d: 22, h: 72 }
/** Колыбель: две дуги на полозьях, перекладина, ложе с одеяльцем. */
function Besik() {
  const { w, d, h } = BESIK
  const f = turned
  const rocker = (x: number) => `M${str(f(x, -d - 5, 9))} Q${str(f(x, 0, -7))} ${str(f(x, d + 5, 9))}`
  const arch = (x: number) =>
    `M${str(f(x, -d, 6))} L${str(f(x, -d, 42))} Q${str(f(x, -d, h))} ${str(f(x, 0, h))} Q${str(f(x, d, h))} ${str(f(x, d, 42))} L${str(f(x, d, 6))}`
  const b = boxFaces(f, w - 3, d - 2, 12, 32)
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={`${rocker(-w)} ${rocker(w)}`} fill="none" stroke={WOOD_D} strokeWidth="7" />
      <path d={arch(-w)} fill="none" stroke={WOOD_M} strokeWidth="7" />
      <g stroke={WOOD_D} strokeWidth="3.5">
        <path d={b.side} fill={WOOD_M} />
        <path d={b.top} fill={CREAM} />
        {/* одеяльце */}
        <path
          d={`M${str(f(-16, d - 2, 32))} L${str(f(w - 3, d - 2, 32))} L${str(f(w - 3, -d + 2, 32))} Q${str(f(w - 12, 0, 50))} ${str(f(8, 0, 50))} Q${str(f(-14, 0, 50))} ${str(f(-16, d - 2, 32))} Z`}
          fill="#7CC4B5"
          stroke="#2F786A"
        />
        <path d={b.front} fill={WOOD} />
      </g>
      <path d={line([f(-w + 14, d - 2, 22), f(w - 16, d - 2, 22)])} stroke={GOLD} strokeWidth="5" />
      <path d={arch(w)} fill="none" stroke={WOOD} strokeWidth="7" />
      <path d={line([f(-w - 5, 0, h), f(w + 5, 0, h)])} stroke={WOOD_D} strokeWidth="8" />
    </g>
  )
}

/** Очаг: огонь в кольце камней под железным треножником. */
const STONES = Array.from({ length: 10 }, (_, i) => {
  const a = ((i * 36 + 18) * Math.PI) / 180
  return proj(Math.cos(a) * 41, Math.sin(a) * 41, 0)
}).sort((a, b) => a[1] - b[1])
const Stone = ({ p }: { p: P2 }) => <ellipse cx={p[0]} cy={p[1]} rx="12" ry="8" fill="#B5AA9F" stroke="#6F665F" strokeWidth="2.5" />
const Oshaq = () => (
  <g strokeLinejoin="round" strokeLinecap="round">
    <path d="M0 -8 V-60" stroke="#45424A" strokeWidth="5" />
    {STONES.slice(0, 5).map((p) => (
      <Stone key={str(p)} p={p} />
    ))}
    <ellipse rx="34" ry="10" fill="#6E5140" />
    <path d="M-24 6 L20 -6 M24 6 L-20 -6" stroke={WOOD_D} strokeWidth="9" />
    <path d="M0 -50 C4 -34 24 -25 23 -7 C22 6 11 9 0 9 C-11 9 -22 6 -23 -7 C-24 -20 -9 -24 0 -50 Z" fill="#F2803C" />
    <path d="M1 -25 C3 -16 13 -11 12 -3 C11 5 6 7 0 7 C-6 7 -11 5 -11 -3 C-11 -11 -2 -13 1 -25 Z" fill="#FFD25A" />
    {STONES.slice(5).map((p) => (
      <Stone key={str(p)} p={p} />
    ))}
    <path d="M-32 -60 L-42 11 M32 -60 L42 11" stroke="#45424A" strokeWidth="6" />
    <ellipse cy="-61" rx="34" ry="8" fill="none" stroke="#45424A" strokeWidth="6" />
  </g>
)

interface InsideDef {
  /** Зона предмета: сюда кладут и сюда нажимают. Зоны не перекрываются. */
  hit: Box
  trayBox: string
  /** Предмет сам по себе: для лотка и карточки. */
  Art: () => ReactElement
  /** Предмет на своём месте в юрте. */
  Shape: () => ReactElement
  /** Мягкий силуэт пустого места, точно по форме предмета. */
  Slot: (p: { highlight?: boolean }) => ReactElement
  Touch: () => ReactElement
  voice: Speakable | undefined
  /** Фраза на карточке: для чего этот предмет. */
  fact: Speakable
}

interface DefArgs {
  hit: Box
  trayBox: string
  Art: () => ReactElement
  /** Куда поставить рисунок на сцене. */
  place?: string
  /** Мягкая тень на полу: центр и радиусы. */
  shadow?: { cx?: number; cy: number; rx: number; ry: number }
  voice: Speakable | undefined
  fact: Speakable
}

const def = ({ hit, trayBox, Art, place, shadow, voice, fact }: DefArgs): InsideDef => ({
  hit,
  trayBox,
  Art,
  Shape: () => (
    <g transform={place}>
      {shadow && <ellipse {...shadow} fill="url(#inside-shadow)" />}
      <Art />
    </g>
  ),
  Slot: ({ highlight }) => (
    <g transform={place}>
      <g filter={highlight ? 'url(#inside-glow)' : 'url(#inside-ghost)'}>
        <Art />
      </g>
    </g>
  ),
  Touch: () => <rect x={hit.x} y={hit.y} width={hit.w} height={hit.h} {...touch} />,
  voice,
  fact,
})

// Этих слов нет в content.json: там они попали бы в карточки и «Найди пару».
const say = (file: string, kk: string, ru: string): Speakable => ({
  audio: { kk: `/assets/audio/kk/${file}.mp3`, ru: `/assets/audio/ru/${file}.mp3` },
  label: { kk, ru },
})

export const ITEMS: Record<InsideId, InsideDef> = {
  tor: def({
    // Правая часть тұскиіза — место домбыры.
    hit: { x: 113, y: 94, w: 98, h: 110 },
    trayBox: '112 96 176 110',
    Art: Tor,
    voice: say('tor', 'төр', 'тёр'),
    fact: say('phrase-tor', 'Төр — қонаққа арналған құрметті орын.', 'Тёр — почётное место для гостей.'),
  }),
  sandyq: def({
    hit: { x: 4, y: 118, w: 106, h: 106 },
    trayBox: '-52 -86 104 96',
    Art: Sandyq,
    place: 'translate(57 213)',
    shadow: { cy: 4, rx: 60, ry: 10 },
    voice: findItem('sandyq'),
    fact: say('phrase-sandyq', 'Сандыққа киім мен бағалы заттар салады.', 'В сундук кладут одежду и ценные вещи.'),
  }),
  dombyra: def({
    hit: { x: 213, y: 94, w: 74, h: 110 },
    trayBox: '-36 -68 72 138',
    Art: Dombyra,
    place: 'translate(241 152) scale(0.7)',
    shadow: { cx: 6, cy: 38, rx: 36, ry: 38 },
    voice: findItem('dombyra'),
    fact: say('phrase-dombyra', 'Домбырамен күй тартады.', 'На домбре играют кюй.'),
  }),
  kebezhe: def({
    hit: { x: 290, y: 130, w: 106, h: 94 },
    trayBox: '-50 -68 100 78',
    Art: Kebezhe,
    place: 'translate(343 213)',
    shadow: { cy: 4, rx: 58, ry: 10 },
    voice: say('kebezhe', 'кебеже', 'кебеже'),
    fact: say('phrase-kebezhe', 'Кебежеге азық-түлік салады.', 'В кебеже хранят продукты.'),
  }),
  besik: def({
    hit: { x: 264, y: 228, w: 130, h: 106 },
    trayBox: '-66 -86 132 108',
    Art: Besik,
    place: 'translate(329 310)',
    shadow: { cy: 4, rx: 72, ry: 17 },
    voice: say('besik', 'бесік', 'колыбель'),
    fact: say('phrase-besik', 'Бесікте сәби ұйықтайды.', 'В колыбели спит малыш.'),
  }),
  oshaq: def({
    hit: { x: 136, y: 228, w: 126, h: 106 },
    trayBox: '-60 -74 120 100',
    Art: Oshaq,
    place: 'translate(200 305)',
    shadow: { cy: 5, rx: 68, ry: 21 },
    voice: say('oshaq', 'ошақ', 'очаг'),
    fact: say('phrase-oshaq', 'Ошақта ас піседі.', 'На очаге готовят еду.'),
  }),
}
