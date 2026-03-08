import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'

export interface MultiSelectOption {
  value: string
  label: string
}

interface MultiSelectProps {
  options: MultiSelectOption[]
  value: string[]
  onChange: (selected: string[]) => void
  placeholder?: string
  label?: string
  className?: string
  maxHeight?: string
}

/**
 * MultiSelect dropdown component for category filtering
 * Allows users to select multiple options from a dropdown list
 * Requirements: 3.1, 3.3, 3.4
 */
export const MultiSelect: React.FC<MultiSelectProps> = ({
  options,
  value,
  onChange,
  placeholder,
  className = '',
  maxHeight = '300px',
}) => {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleToggle = useCallback((optionValue: string) => {
    onChange(
      value.includes(optionValue)
        ? value.filter((v) => v !== optionValue)
        : [...value, optionValue]
    )
  }, [value, onChange])

  const handleSelectAll = useCallback(() => {
    onChange(options.map((opt) => opt.value))
  }, [options, onChange])

  const handleDeselectAll = useCallback(() => {
    onChange([])
  }, [onChange])

  const getDisplayText = (): string => {
    if (value.length === 0) {
      return placeholder || t('common.selectAll')
    }
    if (value.length === options.length) {
      return t('common.selectAll')
    }
    if (value.length === 1) {
      const selected = options.find((opt) => opt.value === value[0])
      return selected?.label || value[0]
    }
    return `${value.length} ${t('common.filter')}`
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-2 text-left bg-slate-800 border border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent hover:bg-slate-700/50"
        aria-label={placeholder || t('common.filter')}
        aria-expanded={isOpen}
      >
        <div className="flex items-center justify-between">
          <span className={value.length > 0 ? 'text-slate-200' : 'text-slate-500'}>
            {getDisplayText()}
          </span>
          <div className="flex items-center space-x-2">
            {value.length > 0 && (
              <span className="px-2 py-1 text-xs font-medium text-teal-400 bg-teal-900/30 rounded-full">
                {value.length}
              </span>
            )}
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
        </div>
      </button>

      {isOpen && (
        <div
          className="absolute z-10 w-full mt-2 bg-slate-800 border border-slate-600 rounded-lg"
          style={{ maxHeight }}
        >
          {/* Select/Deselect all buttons */}
          <div className="flex justify-between p-2 border-b border-slate-700/50">
            <button
              type="button"
              onClick={handleSelectAll}
              className="px-3 py-1 text-sm text-teal-400 hover:text-teal-300 hover:bg-teal-900/30 rounded"
            >
              {t('common.selectAll')}
            </button>
            <button
              type="button"
              onClick={handleDeselectAll}
              className="px-3 py-1 text-sm text-slate-400 hover:text-slate-300 hover:bg-slate-700/50 rounded"
            >
              {t('common.deselectAll')}
            </button>
          </div>

          {/* Options list */}
          <div className="overflow-y-auto" style={{ maxHeight: `calc(${maxHeight} - 50px)` }}>
            {options.map((option) => {
              const isSelected = value.includes(option.value)
              return (
                <label
                  key={option.value}
                  className="flex items-center px-4 py-2 hover:bg-slate-700/50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleToggle(option.value)}
                    className="w-4 h-4 text-teal-600 bg-slate-800 border-slate-600 rounded focus:ring-teal-500"
                  />
                  <span className="ml-3 text-sm text-slate-300">{option.label}</span>
                </label>
              )
            })}
          </div>

          {/* Apply button */}
          <div className="p-2 border-t border-slate-700/50">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-full px-4 py-2 text-sm text-white bg-teal-600 rounded hover:bg-teal-700"
            >
              {t('common.apply')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
