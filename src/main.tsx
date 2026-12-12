import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { unlockAudio, wakeAudio } from './audio/audio'
import './index.css'

// Звук разрешают только настоящие жесты: для касания это отпускание пальца, а не pointerdown.
// Слушатели не снимаем: после сворачивания приложения звук засыпает, и его снова будит жест.
for (const type of ['pointerup', 'touchend', 'click', 'keydown']) {
  window.addEventListener(type, unlockAudio, { capture: true, passive: true })
}
document.addEventListener('visibilitychange', wakeAudio)
window.addEventListener('pageshow', wakeAudio)

// Без контекстного меню на долгом нажатии и без жестового зума (iOS Safari).
// В полях ввода меню оставляем: родителю нужно вставить код из SMS или пароль.
const isField = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement
window.addEventListener('contextmenu', (e) => {
  if (!isField(e.target)) e.preventDefault()
})
document.addEventListener('gesturestart', (e) => e.preventDefault())
document.addEventListener(
  'dblclick',
  (e) => {
    if (!isField(e.target)) e.preventDefault()
  },
  { passive: false },
)

// Офлайн-режим: сервис-воркер обновляется сам.
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
