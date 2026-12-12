// Короткие звуковые эффекты синтезируются через WebAudio — файлы не нужны.
import { useSettings } from '../store/settings'

// iPhone: режим «playback» — звук слышен и при включённом беззвучном режиме.
// Ставим при загрузке модуля, то есть до создания любого AudioContext (и нашего, и Howler).
try {
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (session) session.type = 'playback'
} catch {
  /* не поддерживается */
}

let ctx: AudioContext | null = null

export function getAudioContext(): AudioContext | null {
  if (ctx) return ctx
  try {
    const w = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }
    const AC = w.AudioContext || w.webkitAudioContext
    if (AC) ctx = new AC()
  } catch {
    ctx = null
  }
  return ctx
}

/**
 * Мягкий тон: только синусоида, плавное начало и долгое затухание до нуля (без щелчков на краях).
 * Ниже ~300 Гц не опускаемся: динамики телефонов такие звуки почти не передают.
 */
function tone(freq: number, start: number, dur: number, gain: number) {
  const c = getAudioContext()
  if (!c || !useSettings.getState().sound) return
  try {
    const t = c.currentTime + start
    const attack = Math.min(0.03, dur / 4)
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, t)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + attack)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    g.gain.linearRampToValueAtTime(0, t + dur + 0.02)
    osc.connect(g).connect(c.destination)
    osc.start(t)
    osc.stop(t + dur + 0.05)
  } catch {
    /* звук не обязателен */
  }
}

export const sfx = {
  /** Нажатие на кнопку. */
  pop: () => tone(494, 0, 0.16, 0.1),
  /** Переворот карточки. */
  flip: () => {
    tone(370, 0, 0.14, 0.07)
    tone(466, 0.07, 0.16, 0.07)
  },
  /** Верно. */
  success: () => {
    tone(523, 0, 0.25, 0.1)
    tone(659, 0.12, 0.25, 0.1)
    tone(784, 0.24, 0.4, 0.1)
  },
  /** Мягкий звук «не то» — без негатива. */
  soft: () => {
    tone(294, 0, 0.28, 0.08)
    tone(587, 0, 0.2, 0.02) // тихая октава, чтобы было слышно на телефоне
  },
  /** Праздник: поверх него звучит голос, поэтому тихо. */
  fanfare: () => [392, 494, 587, 784, 587, 784].forEach((f, i) => tone(f, i * 0.15, 0.4, 0.08)),
  /** Часть юрты встала на место. */
  snap: () => {
    tone(330, 0, 0.16, 0.08)
    tone(523, 0.08, 0.28, 0.1)
  },
}
