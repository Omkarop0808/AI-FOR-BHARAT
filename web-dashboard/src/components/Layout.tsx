import { useState } from 'react'
import { Link, useLocation, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { useSessionTimeout } from '../hooks/useSessionTimeout'
import { SessionTimeoutWarning } from './SessionTimeoutWarning'

interface NavItem {
  path: string
  label: string
  icon: string
}

export function Layout() {
  const { t } = useTranslation()
  const location = useLocation()
  const { logout } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { showWarning, extendSession, dismissWarning } = useSessionTimeout()

  const navItems: NavItem[] = [
    { path: '/', label: t('navigation.overview'), icon: '📊' },
    { path: '/sessions', label: t('navigation.sessions'), icon: '📝' },
    { path: '/skills', label: t('navigation.skills'), icon: '🎯' },
    { path: '/productivity', label: t('navigation.productivity'), icon: '📈' },
    { path: '/risks', label: t('navigation.risks'), icon: '🛡️' },
    { path: '/insights', label: t('navigation.insights'), icon: '💡' },
    { path: '/achievements', label: t('navigation.achievements'), icon: '\uD83C\uDFC6' },
    { path: '/activity', label: t('navigation.activity'), icon: '\uD83D\uDCE1' },
    { path: '/settings', label: t('navigation.settings'), icon: '\u2699\uFE0F' },
  ]

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/'
    }
    return location.pathname.startsWith(path)
  }

  const getBreadcrumbs = () => {
    const paths = location.pathname.split('/').filter(Boolean)
    const breadcrumbs = [{ path: '/', label: t('navigation.home') }]

    paths.forEach((_segment, index) => {
      const fullPath = '/' + paths.slice(0, index + 1).join('/')
      const navItem = navItems.find((item) => item.path === fullPath)
      if (navItem) {
        breadcrumbs.push({ path: fullPath, label: navItem.label })
      }
    })

    return breadcrumbs
  }

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <div className="min-h-screen bg-slate-900">
      {/* Session Timeout Warning */}
      {showWarning && <SessionTimeoutWarning onExtend={extendSession} onDismiss={dismissWarning} />}

      {/* Top Navigation Bar */}
      <nav className="glass-card !rounded-none border-t-0 border-l-0 border-r-0 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Brand */}
            <div className="flex items-center">
              <Link to="/" className="flex items-center space-x-2 group">
                <span className="text-2xl group-hover:scale-110 transition-transform">👨‍💻</span>
                <span className="text-xl font-bold text-gradient">CodePartner</span>
              </Link>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActive(item.path)
                      ? 'bg-teal-500/15 text-teal-400 shadow-sm shadow-teal-500/10'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                  aria-current={isActive(item.path) ? 'page' : undefined}
                >
                  <span className="mr-1.5">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
              <button
                onClick={handleLogout}
                className="ml-3 px-4 py-2 text-sm font-medium text-slate-300 bg-slate-800 border border-slate-700 rounded-lg hover:bg-red-500/15 hover:text-red-400 hover:border-red-500/30 transition-all"
              >
                {t('auth.logout')}
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {mobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-700/50">
            <div className="px-3 pt-2 pb-3 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2.5 rounded-lg text-base font-medium transition-all ${
                    isActive(item.path)
                      ? 'bg-teal-500/15 text-teal-400'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                  aria-current={isActive(item.path) ? 'page' : undefined}
                >
                  <span className="mr-2">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
              <button
                onClick={() => {
                  handleLogout()
                  setMobileMenuOpen(false)
                }}
                className="w-full text-left px-3 py-2.5 rounded-lg text-base font-medium text-red-400 hover:bg-red-500/10"
              >
                {t('auth.logout')}
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Breadcrumb Navigation */}
      {location.pathname !== '/' && (
        <div className="border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <nav className="flex" aria-label="Breadcrumb">
              <ol className="flex items-center space-x-2 text-sm">
                {getBreadcrumbs().map((crumb, index) => (
                  <li key={crumb.path} className="flex items-center">
                    {index > 0 && (
                      <svg
                        className="h-4 w-4 text-slate-600 mx-2"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                    {index === getBreadcrumbs().length - 1 ? (
                      <span className="text-slate-300 font-medium">{crumb.label}</span>
                    ) : (
                      <Link
                        to={crumb.path}
                        className="text-teal-400 hover:text-teal-300 transition-colors"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-slate-600">
            © {new Date().getFullYear()} CodePartner — AI Engineering Guardian for Indian Developers
          </p>
        </div>
      </footer>
    </div>
  )
}
