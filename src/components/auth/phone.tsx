import { useRef, type ComponentProps } from 'react'
import { TextField } from './ui'

export const PHONE_DIGITS = 10

/** 10 цифр после +7 → «+7 (701) 234-56-78» (частично, по мере ввода). */
export function formatPhone(d: string): string {
  if (!d) return ''
  let s = `+7 (${d.slice(0, 3)}`
  if (d.length > 3) s += `) ${d.slice(3, 6)}`
  if (d.length > 6) s += `-${d.slice(6, 8)}`
  if (d.length > 8) s += `-${d.slice(8, 10)}`
  return s
}

export const toE164 = (digits: string) => `+7${digits}`
export const fromE164 = (phone: string) => phone.replace(/^\+7/, '')

/** Цифры номера из того, что ввёл или вставил пользователь. */
function parse(raw: string): string {
  let rest = raw.trim()
  if (rest.startsWith('+7')) rest = rest.slice(2)
  let d = rest.replace(/\D/g, '')
  // Вставили полный номер: 8 701… или 7 701…
  if (d.length > PHONE_DIGITS && (d[0] === '8' || d[0] === '7')) d = d.slice(1)
  return d.slice(0, PHONE_DIGITS)
}

type Props = Omit<ComponentProps<typeof TextField>, 'value' | 'onChange' | 'type'> & {
  digits: string
  onDigits: (digits: string) => void
}

/** Поле телефона с маской +7 (___) ___-__-__. Хранит только 10 цифр. */
export function PhoneField({ digits, onDigits, ...rest }: Props) {
  const prev = useRef(formatPhone(digits))
  return (
    <TextField
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      placeholder="+7 (___) ___-__-__"
      value={formatPhone(digits)}
      onChange={(e) => {
        const raw = e.target.value
        let next = parse(raw)
        // Стёрли скобку или дефис — стираем и цифру перед ними.
        if (next === digits && raw.length < prev.current.length) next = digits.slice(0, -1)
        prev.current = formatPhone(next)
        onDigits(next)
      }}
      {...rest}
    />
  )
}
