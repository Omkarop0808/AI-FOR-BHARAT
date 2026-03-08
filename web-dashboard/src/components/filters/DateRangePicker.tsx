import React, { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

interface DateRange {
  start: Date | null
  end: Date | null
}

interface DateRangePickerProps {
  value: DateRange
  onChange: (range: DateRange) => void
  className?: string
  minDate?: Date
  maxDate?: Date
}

/**
 * DateRangePicker component for date range selection
 * Allows users to select start and end dates for filtering
 * Requirements: 3.3
 */
export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  className = '',
  minDate,
  maxDate,
}) => {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)

  const formatDate = (date: Date | null): string => {
    if (!date) return ''
    return date.toISOString().split('T')[0]
  }

  const parseDate = (dateString: string): Date | null => {
    if (!dateString) return null
    const date = new Date(dateString)
    return isNaN(date.getTime()) ? null : date
  }

  const handleStartChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newStart = parseDate(e.target.value)
      onChange({ ...value, start: newStart })
    },
    [value, onChange]
  )

  const handleEndChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newEnd = parseDate(e.target.value)
      onChange({ ...value, end: newEnd })
    },
    [value, onChange]
  )

  const handleClear = useCallback(() => {
    onChange({ start: null, end: null })
  }, [onChange])

  const handlePreset = useCallback(
    (preset: 'today' | 'yesterday' | 'lastWeek' | 'lastMonth') => {
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      let start: Date
      let end: Date = today

      switch (preset) {
        case 'today':
          start = today
          break
        case 'yesterday':
          start = new Date(today)
          start.setDate(start.getDate() - 1)
          end = new Date(today)
          end.setDate(end.getDate() - 1)
          break
        case 'lastWeek':
          start = new Date(today)
          start.setDate(start.getDate() - 7)
          break
        case 'lastMonth':
          start = new Date(today)
          start.setMonth(start.getMonth() - 1)
          break
      }

      onChange({ start, end })
      setIsOpen(false)
    },
    [onChange]
  )

  const hasValue = value.start || value.end

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full px-4 py-2 text-left bg-slate-800 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent hover:bg-slate-700/50"
          aria-label={t('sessions.dateRange')}
          aria-expanded={isOpen}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <svg
                className="w-5 h-5 text-slate-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <span className={hasValue ? 'text-slate-200' : 'text-slate-500'}>
                {hasValue
                  ? `${formatDate(value.start)} - ${formatDate(value.end)}`
                  : t('sessions.dateRange')}
              </span>
            </div>
            <svg
              className={`w-5 h-5 text-slate-500 transition-transform ${
                isOpen ? 'transform rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </button>

        {isOpen && (
          <div className="absolute z-10 w-full mt-2 bg-slate-800 border border-slate-600 rounded-lg">
            <div className="p-4 space-y-4">
              {/* Preset buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handlePreset('today')}
                  className="px-3 py-2 text-sm text-slate-300 bg-slate-700/50 rounded hover:bg-slate-700"
                >
                  {t('dateTime.today')}
                </button>
                <button
                  type="button"
                  onClick={() => handlePreset('yesterday')}
                  className="px-3 py-2 text-sm text-slate-300 bg-slate-700/50 rounded hover:bg-slate-700"
                >
                  {t('dateTime.yesterday')}
                </button>
                <button
                  type="button"
                  onClick={() => handlePreset('lastWeek')}
                  className="px-3 py-2 text-sm text-slate-300 bg-slate-700/50 rounded hover:bg-slate-700"
                >
                  {t('dateTime.lastWeek')}
                </button>
                <button
                  type="button"
                  onClick={() => handlePreset('lastMonth')}
                  className="px-3 py-2 text-sm text-slate-300 bg-slate-700/50 rounded hover:bg-slate-700"
                >
                  {t('dateTime.lastMonth')}
                </button>
              </div>

              {/* Custom date inputs */}
              <div className="space-y-2">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    {t('dateTime.from')}
                  </label>
                  <input
                    type="date"
                    value={formatDate(value.start)}
                    onChange={handleStartChange}
                    min={minDate ? formatDate(minDate) : undefined}
                    max={maxDate ? formatDate(maxDate) : undefined}
                    className="w-full px-3 py-2 bg-slate-900 text-slate-200 border border-slate-600 rounded focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    {t('dateTime.to')}
                  </label>
                  <input
                    type="date"
                    value={formatDate(value.end)}
                    onChange={handleEndChange}
                    min={value.start ? formatDate(value.start) : minDate ? formatDate(minDate) : undefined}
                    max={maxDate ? formatDate(maxDate) : undefined}
                    className="w-full px-3 py-2 bg-slate-900 text-slate-200 border border-slate-600 rounded focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex justify-between pt-2 border-t border-slate-700/50">
                <button
                  type="button"
                  onClick={handleClear}
                  className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200"
                >
                  {t('common.clear')}
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 text-sm text-white bg-teal-600 rounded hover:bg-teal-700"
                >
                  {t('common.apply')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
