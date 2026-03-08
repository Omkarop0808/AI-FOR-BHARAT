import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { SyncProvider } from './contexts/SyncContext'
import { ToastProvider } from './contexts/ToastContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { OverviewPage } from './pages/OverviewPage'
import { SettingsPage } from './pages/SettingsPage'
import { lazy, Suspense } from 'react'

// Lazy load pages for code splitting
const SessionsPage = lazy(() => import('./pages/SessionsPage').then(m => ({ default: m.SessionsPage })))
const SkillsPage = lazy(() => import('./pages/SkillsPage').then(m => ({ default: m.SkillsPage })))
const ProductivityPage = lazy(() => import('./pages/ProductivityPage').then(m => ({ default: m.ProductivityPage })))
const RisksPage = lazy(() => import('./pages/RisksPage').then(m => ({ default: m.RisksPage })))
const InsightsPage = lazy(() => import('./pages/InsightsPage').then(m => ({ default: m.InsightsPage })))
const AchievementsPage = lazy(() => import('./pages/AchievementsPage').then(m => ({ default: m.AchievementsPage })))
const ActivityPage = lazy(() => import('./pages/ActivityPage').then(m => ({ default: m.ActivityPage })))

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-lg text-slate-400">Loading...</div>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <SyncProvider>
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />

              {/* Protected routes with layout */}
              <Route
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<OverviewPage />} />
                <Route
                  path="/sessions"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <SessionsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/skills"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <SkillsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/productivity"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProductivityPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/risks"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <RisksPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/insights"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <InsightsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/achievements"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <AchievementsPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/activity"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ActivityPage />
                    </Suspense>
                  }
                />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              {/* Catch all - redirect to home */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SyncProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
