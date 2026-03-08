import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { apiService } from '../services/api.service'
import type { UserSettings } from '../types'

function generateToken(userId: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let randomPart = ''
  for (let i = 0; i < 32; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return `cptkn_${userId}_${randomPart}`
}

export function SettingsPage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [userToken, setUserToken] = useState('')
  const [settings, setSettings] = useState<UserSettings>({
    userId: user?.userId || '',
    language: 'en',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    notifications: {
      emailNotifications: true,
      riskAlerts: true,
      achievementNotifications: true,
      weeklyReports: false,
    },
    visualization: {
      colorScheme: 'default',
      chartType: 'line',
      defaultTimeRange: 'month',
      dashboardMetrics: ['sessions', 'skills', 'risks'],
    },
  })

  useEffect(() => {
    loadSettings()
  }, [user])

  useEffect(() => {
    // Generate or retrieve user token
    const uid = user?.userId || 'default'
    const storageKey = `codepartner_user_token_${uid}`
    const existingToken = localStorage.getItem(storageKey)
    if (existingToken) {
      setUserToken(existingToken)
    } else {
      const newToken = generateToken(uid)
      localStorage.setItem(storageKey, newToken)
      setUserToken(newToken)
    }
  }, [user?.userId])

  const handleRegenerateToken = useCallback(() => {
    const uid = user?.userId || 'default'
    const storageKey = `codepartner_user_token_${uid}`
    const newToken = generateToken(uid)
    localStorage.setItem(storageKey, newToken)
    setUserToken(newToken)
    showToast('Token regenerated successfully', 'success')
  }, [user?.userId, showToast])

  const loadSettings = async () => {
    if (!user?.userId) return

    try {
      setLoading(true)
      const data = await apiService.getSettings(user.userId)
      setSettings(data)
    } catch (error) {
      console.error('Failed to load settings:', error)
      showToast('Failed to load settings', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!user?.userId) return

    try {
      setSaving(true)
      await apiService.updateSettings(user.userId, settings)

      // Apply language change immediately
      if (settings.language !== i18n.language) {
        await i18n.changeLanguage(settings.language)
      }

      showToast(t('settings.saveSuccess'), 'success')
    } catch (error) {
      console.error('Failed to save settings:', error)
      showToast(t('settings.saveError'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleCopyToken = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(userToken)
      setCopied(true)
      showToast('Token copied to clipboard', 'success')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast('Failed to copy token', 'error')
    }
  }, [userToken, showToast])

  const handleLanguageChange = (language: 'en' | 'hi' | 'ta' | 'te') => {
    setSettings({ ...settings, language })
  }

  const handleTimezoneChange = (timezone: string) => {
    setSettings({ ...settings, timezone })
  }

  const handleNotificationChange = (key: keyof typeof settings.notifications, value: boolean) => {
    setSettings({
      ...settings,
      notifications: { ...settings.notifications, [key]: value },
    })
  }

  const handleVisualizationChange = (
    key: keyof typeof settings.visualization,
    value: string | string[]
  ) => {
    setSettings({
      ...settings,
      visualization: { ...settings.visualization, [key]: value },
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-slate-400">{t('common.loading')}</div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold text-white mb-8">{t('settings.title')}</h1>

      {/* VS Code Extension Token */}
      <section className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold text-slate-200 mb-2">VS Code Extension Token</h2>
        <p className="text-sm text-slate-400 mb-4">
          Use this token to connect your VS Code extension to your dashboard account.
        </p>
        <div className="flex items-center gap-3">
          <input
            type="text"
            readOnly
            value={userToken}
            className="flex-1 px-4 py-2 bg-slate-900 text-slate-300 border border-slate-600 rounded-md font-mono text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            onClick={handleCopyToken}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900 flex items-center gap-2"
          >
            {copied ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Copied
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                </svg>
                Copy
              </>
            )}
          </button>
          <button
            onClick={handleRegenerateToken}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Regenerate
          </button>
        </div>
      </section>

      {/* Language Settings */}
      <section className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold text-slate-200 mb-4">{t('settings.language')}</h2>
        <div className="space-y-2">
          {(['en', 'hi', 'ta', 'te'] as const).map((lang) => (
            <label key={lang} className="flex items-center space-x-3 cursor-pointer">
              <input
                type="radio"
                name="language"
                value={lang}
                checked={settings.language === lang}
                onChange={() => handleLanguageChange(lang)}
                className="w-4 h-4 text-teal-600 focus:ring-teal-500 bg-slate-800 border-slate-600"
              />
              <span className="text-slate-300">{t(`settings.languages.${lang}`)}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Timezone Settings */}
      <section className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold text-slate-200 mb-4">{t('settings.timezone')}</h2>
        <select
          value={settings.timezone}
          onChange={(e) => handleTimezoneChange(e.target.value)}
          className="w-full px-4 py-2 bg-slate-800 text-slate-200 border border-slate-600 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-transparent"
        >
          <option value="UTC">UTC</option>
          <option value="America/New_York">Eastern Time</option>
          <option value="America/Chicago">Central Time</option>
          <option value="America/Denver">Mountain Time</option>
          <option value="America/Los_Angeles">Pacific Time</option>
          <option value="Europe/London">London</option>
          <option value="Europe/Paris">Paris</option>
          <option value="Asia/Kolkata">India Standard Time</option>
          <option value="Asia/Tokyo">Tokyo</option>
          <option value="Australia/Sydney">Sydney</option>
        </select>
      </section>

      {/* Notification Settings */}
      <section className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold text-slate-200 mb-4">
          {t('settings.notifications')}
        </h2>
        <div className="space-y-4">
          {Object.entries(settings.notifications).map(([key, value]) => (
            <label key={key} className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">
                {t(`settings.notificationOptions.${key}`)}
              </span>
              <input
                type="checkbox"
                checked={value}
                onChange={(e) =>
                  handleNotificationChange(
                    key as keyof typeof settings.notifications,
                    e.target.checked
                  )
                }
                className="w-5 h-5 text-teal-600 focus:ring-teal-500 rounded bg-slate-800 border-slate-600"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Visualization Settings */}
      <section className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6 mb-6">
        <h2 className="text-xl font-semibold text-slate-200 mb-4">
          {t('settings.visualization')}
        </h2>

        {/* Color Scheme */}
        <div className="mb-4">
          <label className="block text-slate-300 mb-2">{t('settings.colorScheme')}</label>
          <select
            value={settings.visualization.colorScheme}
            onChange={(e) => handleVisualizationChange('colorScheme', e.target.value)}
            className="w-full px-4 py-2 bg-slate-800 text-slate-200 border border-slate-600 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          >
            <option value="default">{t('settings.colorSchemes.default')}</option>
            <option value="colorblind">{t('settings.colorSchemes.colorblind')}</option>
            <option value="dark">{t('settings.colorSchemes.dark')}</option>
          </select>
        </div>

        {/* Chart Type */}
        <div className="mb-4">
          <label className="block text-slate-300 mb-2">{t('settings.chartType')}</label>
          <select
            value={settings.visualization.chartType}
            onChange={(e) => handleVisualizationChange('chartType', e.target.value)}
            className="w-full px-4 py-2 bg-slate-800 text-slate-200 border border-slate-600 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          >
            <option value="line">{t('settings.chartTypes.line')}</option>
            <option value="bar">{t('settings.chartTypes.bar')}</option>
          </select>
        </div>

        {/* Default Time Range */}
        <div className="mb-4">
          <label className="block text-slate-300 mb-2">{t('settings.defaultTimeRange')}</label>
          <select
            value={settings.visualization.defaultTimeRange}
            onChange={(e) => handleVisualizationChange('defaultTimeRange', e.target.value)}
            className="w-full px-4 py-2 bg-slate-800 text-slate-200 border border-slate-600 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          >
            <option value="week">{t('settings.timeRanges.week')}</option>
            <option value="month">{t('settings.timeRanges.month')}</option>
            <option value="quarter">{t('settings.timeRanges.quarter')}</option>
          </select>
        </div>
      </section>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-3 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {saving ? t('common.saving') : t('common.save')}
        </button>
      </div>
    </div>
  )
}
