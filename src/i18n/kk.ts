// Казахские тексты для экранов родителя. Пока не переведены:
// всё, чего здесь нет, берётся из ru.ts. Переводить можно по одному ключу.
// Когда перевод будет готов, включите KK_READY в ./index.ts.
import type { Dict } from './ru'

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] }

export const kk: DeepPartial<Dict> = {
  language: {
    kkSoon: 'Қазақ тілі жақында. Пока продолжим на русском',
  },
}
