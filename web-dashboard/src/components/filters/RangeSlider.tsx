import React, { useState, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

interface RangeSliderProps {
  min: number
  max: number
  value: { min: number; max: number }
  onChange: (range: { min: number; max: number }) => void
  step?: number
  label?: string
  formatValue?: (value: number) => string
  className?: string
}

/**
 * RangeSlider component for numeric range filtering
 * Allows users to select a range of values using dual sliders
 * Requirements: 3.4
 */
export const RangeSlider: React.FC<RangeSliderProps> = ({
  min,
  max,
  value,
  onChange,
  step = 1,
  label,
  formatValue = (v) => v.toString(),
  className = '',
}) => {
  const { t } = useTranslation()
  const [localValue, setLocalValue] = useState(value)

  // Update local value when prop value changes
  useEffect(() => {
    setLocalValue(value)
  }, [value])

  const handleMinChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newMin = Number(e.target.value)
      const newValue = {
        min: Math.min(newMin, localValue.max),
        max: localValue.max,
      }
      setLocalValue(newValue)
      onChange(newValue)
    },
    [localValue.max, onChange]
  )

  const handleMaxChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newMax = Number(e.target.value)
      const newValue = {
        min: localValue.min,
        max: Math.max(newMax, localValue.min),
      }
      setLocalValue(newValue)
      onChange(newValue)
    },
    [localValue.min, onChange]
  )

  const handleReset = useCallback(() => {
    const resetValue = { min, max }
    setLocalValue(resetValue)
    onChange(resetValue)
  }, [min, max, onChange])

  // Calculate percentage positions for visual representation
  const minPercent = ((localValue.min - min) / (max - min)) * 100
  const maxPercent = ((localValue.max - min) / (max - min)) * 100

  const isDefault = localValue.min === min && localValue.max === max

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Label and reset button */}
      <div className="flex items-center justify-between">
        {label && <label className="text-sm font-medium text-slate-300">{label}</label>}
        {!isDefault && (
          <button
            type="button"
            onClick={handleReset}
            className="text-sm text-teal-400 hover:text-teal-300"
          >
            {t('common.clear')}
          </button>
        )}
      </div>

      {/* Value display */}
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span className="font-medium">{formatValue(localValue.min)}</span>
        <span className="text-slate-600">-</span>
        <span className="font-medium">{formatValue(localValue.max)}</span>
      </div>

      {/* Slider container */}
      <div className="relative pt-2 pb-6">
        {/* Track background */}
        <div className="absolute w-full h-2 bg-slate-700/50 rounded-full top-2"></div>

        {/* Active track */}
        <div
          className="absolute h-2 bg-teal-500 rounded-full top-2"
          style={{
            left: `${minPercent}%`,
            right: `${100 - maxPercent}%`,
          }}
        ></div>

        {/* Min slider */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={localValue.min}
          onChange={handleMinChange}
          className="absolute w-full h-2 bg-transparent appearance-none pointer-events-none top-2 range-slider-thumb"
          style={{ zIndex: localValue.min > max - 100 ? 5 : 3 }}
          aria-label={`${label || t('common.filter')} minimum`}
        />

        {/* Max slider */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={localValue.max}
          onChange={handleMaxChange}
          className="absolute w-full h-2 bg-transparent appearance-none pointer-events-none top-2 range-slider-thumb"
          style={{ zIndex: 4 }}
          aria-label={`${label || t('common.filter')} maximum`}
        />

        {/* Min value label */}
        <div
          className="absolute text-xs text-slate-400 transform -translate-x-1/2 top-6"
          style={{ left: `${minPercent}%` }}
        >
          {formatValue(localValue.min)}
        </div>

        {/* Max value label */}
        <div
          className="absolute text-xs text-slate-400 transform -translate-x-1/2 top-6"
          style={{ left: `${maxPercent}%` }}
        >
          {formatValue(localValue.max)}
        </div>
      </div>

      {/* Min/Max labels */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{formatValue(min)}</span>
        <span>{formatValue(max)}</span>
      </div>

      <style>{`
        .range-slider-thumb::-webkit-slider-thumb {
          appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #1e293b;
          border: 2px solid #14b8a6;
          cursor: pointer;
          pointer-events: all;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        }

        .range-slider-thumb::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #1e293b;
          border: 2px solid #14b8a6;
          cursor: pointer;
          pointer-events: all;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
        }

        .range-slider-thumb::-webkit-slider-thumb:hover {
          background: #334155;
        }

        .range-slider-thumb::-moz-range-thumb:hover {
          background: #334155;
        }

        .range-slider-thumb:focus {
          outline: none;
        }

        .range-slider-thumb:focus::-webkit-slider-thumb {
          box-shadow: 0 0 0 3px rgba(20, 184, 166, 0.3);
        }

        .range-slider-thumb:focus::-moz-range-thumb {
          box-shadow: 0 0 0 3px rgba(20, 184, 166, 0.3);
        }
      `}</style>
    </div>
  )
}
