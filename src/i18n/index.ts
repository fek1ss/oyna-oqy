import { useMemo } from 'react'
import { useApp } from '../store/app'
import type { Lang } from '../store/settings'
import { kk } from './kk'
import { ru, type Dict } from './ru'

export type { Dict }

/** Казахский интерфейс ещё не переведён: пока для всех показываем русский. */
export const KK_READY = false

function merge<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base
  if (Array.isArray(base)) {
    const o = Array.isArray(over) ? over : []
    return base.map((v, i) => merge(v, o[i])) as T
  }
  if (typeof base === 'object' && base !== null) {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) }
    for (const k of Object.keys(out)) out[k] = merge(out[k], (over as Record<string, unknown>)[k])
    return out as T
  }
  // Пустая строка в переводе = «нет перевода», берём русский.
  return (typeof over === typeof base && over !== '' ? over : base) as T
}

const kkDict = merge(ru, kk)

export function getDict(lang: Lang): Dict {
  return lang === 'kk' && KK_READY ? kkDict : ru
}

/** Тексты на выбранном языке интерфейса. */
export function useT(): Dict {
  const lang = useApp((s) => s.language)
  return useMemo(() => getDict(lang), [lang])
}

/** Подстановка параметров: fmt('Шаг {n} из {total}', { n: 1, total: 5 }). */
export function fmt(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))
}
