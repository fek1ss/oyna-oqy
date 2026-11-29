// Оригинальные иллюстрации к слайдам онбординга. Декоративные: смысл передаёт текст рядом.
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>
const base = (p: P): P => ({ viewBox: '0 0 240 200', 'aria-hidden': true, ...p })

/** 1. Юрта на холме, солнце и кубики с казахскими буквами. */
export const IllPlay = (p: P) => (
  <svg {...base(p)}>
    <circle cx="120" cy="104" r="92" fill="#FFE9C2" />
    <path d="M28 168 Q120 132 212 168 Q200 196 120 196 Q40 196 28 168 Z" fill="#9ED36A" />
    <circle cx="188" cy="46" r="18" fill="#FFD25A" stroke="#E79A1E" strokeWidth="4" />
    <path d="M72 152 V120 Q120 104 168 120 V152 Z" fill="#FFFDF7" stroke="#C9873A" strokeWidth="4" strokeLinejoin="round" />
    <path d="M76 132 Q120 118 164 132" fill="none" stroke="#2E9CCA" strokeWidth="5" strokeDasharray="8 6" strokeLinecap="round" />
    <path d="M64 122 Q120 70 176 122 Q120 104 64 122 Z" fill="#D9483B" stroke="#8E241B" strokeWidth="4" strokeLinejoin="round" />
    <circle cx="120" cy="95" r="6" fill="#FFD25A" stroke="#8E241B" strokeWidth="3" />
    <path d="M110 152 V136 Q120 126 130 136 V152 Z" fill="#F2A541" stroke="#C9873A" strokeWidth="3" strokeLinejoin="round" />
    <g transform="translate(22 128) rotate(-10)">
      <rect width="40" height="40" rx="9" fill="#2E9CCA" />
      <text x="20" y="30" textAnchor="middle" fontSize="26" fontWeight="800" fill="#fff">Ә</text>
    </g>
    <g transform="translate(180 132) rotate(9)">
      <rect width="40" height="40" rx="9" fill="#8C6BD8" />
      <text x="20" y="30" textAnchor="middle" fontSize="26" fontWeight="800" fill="#fff">Қ</text>
    </g>
    <g transform="translate(34 62) rotate(8)">
      <rect width="34" height="34" rx="8" fill="#3BB7A6" />
      <text x="17" y="26" textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff">Ө</text>
    </g>
  </svg>
)

/** 2. Домбыра, карточки «Найди пару» и шаңырақ — чему научится ребёнок. */
export const IllLearn = (p: P) => (
  <svg {...base(p)}>
    <circle cx="120" cy="104" r="92" fill="#E4F1FC" />
    <g transform="rotate(-28 78 112)">
      <rect x="72" y="18" width="12" height="80" rx="5" fill="#B5733A" stroke="#8A5226" strokeWidth="3" />
      <rect x="69" y="14" width="18" height="12" rx="4" fill="#8A5226" />
      <ellipse cx="78" cy="128" rx="28" ry="36" fill="#D9934E" stroke="#8A5226" strokeWidth="4" />
      <circle cx="78" cy="120" r="7" fill="#8A5226" />
      <path d="M76 24 V150 M80 24 V150" stroke="#FFE9C2" strokeWidth="1.5" />
    </g>
    <g transform="translate(132 34) rotate(8)">
      <rect width="56" height="72" rx="10" fill="#8C6BD8" stroke="#5B3FA8" strokeWidth="4" />
      <path d="M28 16 L40 36 L28 56 L16 36 Z" fill="#E4D4F7" />
    </g>
    <g transform="translate(150 92) rotate(-6)">
      <rect width="56" height="72" rx="10" fill="#FFFFFF" stroke="#5B3FA8" strokeWidth="4" />
      <path
        d="M28 18 L32.5 30 L45 31 L35.5 39 L38.5 51 L28 44.5 L17.5 51 L20.5 39 L11 31 L23.5 30 Z"
        fill="#FFC93C"
        stroke="#E39A00"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </g>
    <g transform="translate(118 166)">
      <circle r="20" fill="#FFD25A" stroke="#C9873A" strokeWidth="4" />
      <path d="M-20 0 H20 M0 -20 V20 M-14 -14 L14 14 M14 -14 L-14 14" stroke="#C9873A" strokeWidth="3" />
    </g>
    <g fill="#FFB547">
      <circle cx="200" cy="36" r="5" />
      <circle cx="40" cy="60" r="4" />
      <circle cx="214" cy="176" r="4" />
    </g>
  </svg>
)

/** 3. Щит с сердцем, озвучка и перечёркнутая покупка — спокойно для родителей. */
export const IllSafe = (p: P) => (
  <svg {...base(p)}>
    <circle cx="120" cy="104" r="92" fill="#DDF4EF" />
    <path
      d="M120 26 L172 46 V98 Q172 148 120 174 Q68 148 68 98 V46 Z"
      fill="#3BB7A6"
      stroke="#1F7F73"
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <path d="M120 132 C94 114 90 98 99 88 C107 79 117 82 120 92 C123 82 133 79 141 88 C150 98 146 114 120 132 Z" fill="#FFFFFF" />
    <g transform="translate(40 124)">
      <circle r="24" fill="#FFFFFF" stroke="#2E9CCA" strokeWidth="4" />
      <path d="M-11 -6 H-4 L5 -13 V13 L-4 6 H-11 Z" fill="#2E9CCA" />
      <path d="M10 -8 Q16 0 10 8" fill="none" stroke="#2E9CCA" strokeWidth="3.5" strokeLinecap="round" />
    </g>
    <g transform="translate(200 124)">
      <circle r="24" fill="#FFFFFF" stroke="#D9483B" strokeWidth="4" />
      <text y="10" textAnchor="middle" fontSize="28" fontWeight="800" fill="#3A2A1A">₸</text>
      <path d="M-16 -16 L16 16" stroke="#D9483B" strokeWidth="5" strokeLinecap="round" />
    </g>
  </svg>
)

export const ONBOARDING_ILLUSTRATIONS = [IllPlay, IllLearn, IllSafe]
