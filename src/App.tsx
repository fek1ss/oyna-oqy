import { MotionConfig } from 'framer-motion'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { SettingsPanel } from './components/Settings'
import { Home } from './pages/Home'
import { GuestOnly, RequireAuth, useAuthSync } from './routes/guards'

// Игры грузятся отдельными чанками — главная открывается быстрее.
const CardsCategories = lazy(() => import('./pages/CardsCategories'))
const CardsCategory = lazy(() => import('./pages/CardsCategory'))
const YurtLevels = lazy(() => import('./pages/YurtLevels'))
const YurtPage = lazy(() => import('./pages/YurtPage'))
const MemoryPage = lazy(() => import('./pages/MemoryPage'))

// Экраны для родителя: запуск, вход, регистрация.
const LanguagePage = lazy(() => import('./pages/auth/LanguagePage'))
const OnboardingPage = lazy(() => import('./pages/auth/OnboardingPage'))
const WelcomePage = lazy(() => import('./pages/auth/WelcomePage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const StubPage = lazy(() => import('./pages/auth/StubPage'))

export function App() {
  useAuthSync()
  return (
    // reducedMotion="user": при prefers-reduced-motion анимации трансформаций отключаются.
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Suspense fallback={<div className="screen" />}>
          <Routes>
            {/* Вход выполнен и данные ребёнка заполнены */}
            <Route element={<RequireAuth />}>
              <Route path="/" element={<Home />} />
              <Route path="/cards" element={<CardsCategories />} />
              <Route path="/cards/:id" element={<CardsCategory />} />
              <Route path="/yurt" element={<YurtLevels />} />
              <Route path="/yurt/1" element={<YurtPage key="1" level={1} />} />
              <Route path="/yurt/2" element={<YurtPage key="2" level={2} />} />
              <Route path="/memory" element={<MemoryPage />} />
            </Route>

            {/* Только для гостя */}
            <Route element={<GuestOnly />}>
              <Route path="/language" element={<LanguagePage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/welcome" element={<WelcomePage />} />
              <Route path="/login" element={<LoginPage />} />
            </Route>
            <Route element={<GuestOnly allowIncomplete />}>
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Доступны всем */}
            <Route path="/privacy" element={<StubPage kind="privacy" />} />
            <Route path="/forgot" element={<StubPage kind="forgot" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <SettingsPanel />
      </BrowserRouter>
    </MotionConfig>
  )
}
