import React, { useState } from 'react'
import {
  SearchInput,
  DateRangePicker,
  MultiSelect,
  RangeSlider,
  MultiSelectOption,
} from '../components/filters'

/**
 * Example component demonstrating the usage of all filter components
 * This shows how filters can be used together in a typical filtering scenario
 */
export const FiltersExample: React.FC = () => {
  // Search state
  const [searchTerm, setSearchTerm] = useState('')

  // Date range state
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null,
  })

  // Multi-select state (severity filter)
  const severityOptions: MultiSelectOption[] = [
    { value: 'critical', label: 'Critical' },
    { value: 'high', label: 'High' },
    { value: 'medium', label: 'Medium' },
    { value: 'low', label: 'Low' },
  ]
  const [selectedSeverities, setSelectedSeverities] = useState<string[]>([])

  // Range slider state (duration filter)
  const [durationRange, setDurationRange] = useState({ min: 0, max: 180 })

  // Clear all filters
  const handleClearAll = () => {
    setSearchTerm('')
    setDateRange({ start: null, end: null })
    setSelectedSeverities([])
    setDurationRange({ min: 0, max: 180 })
  }

  // Check if any filters are active
  const hasActiveFilters =
    searchTerm !== '' ||
    dateRange.start !== null ||
    dateRange.end !== null ||
    selectedSeverities.length > 0 ||
    durationRange.min !== 0 ||
    durationRange.max !== 180

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Filter Components Example</h1>
        {hasActiveFilters && (
          <button
            onClick={handleClearAll}
            className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Clear All Filters
          </button>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Search</h2>
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Search by file name, date, or content..."
          />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Date Range</h2>
          <DateRangePicker value={dateRange} onChange={setDateRange} />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Severity Filter</h2>
          <MultiSelect
            options={severityOptions}
            value={selectedSeverities}
            onChange={setSelectedSeverities}
            placeholder="Select severity levels"
          />
        </div>

        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Duration Range</h2>
          <RangeSlider
            min={0}
            max={180}
            value={durationRange}
            onChange={setDurationRange}
            label="Session Duration"
            formatValue={(v) => `${v} min`}
          />
        </div>
      </div>

      {/* Display current filter state */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Current Filter State</h2>
        <div className="space-y-2 text-sm">
          <div>
            <span className="font-medium">Search Term:</span>{' '}
            <span className="text-gray-600">{searchTerm || '(none)'}</span>
          </div>
          <div>
            <span className="font-medium">Date Range:</span>{' '}
            <span className="text-gray-600">
              {dateRange.start && dateRange.end
                ? `${dateRange.start.toLocaleDateString()} - ${dateRange.end.toLocaleDateString()}`
                : '(none)'}
            </span>
          </div>
          <div>
            <span className="font-medium">Selected Severities:</span>{' '}
            <span className="text-gray-600">
              {selectedSeverities.length > 0 ? selectedSeverities.join(', ') : '(none)'}
            </span>
          </div>
          <div>
            <span className="font-medium">Duration Range:</span>{' '}
            <span className="text-gray-600">
              {durationRange.min} - {durationRange.max} minutes
            </span>
          </div>
        </div>
      </div>

      {/* Usage instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h2 className="text-lg font-semibold text-blue-900 mb-3">Usage Instructions</h2>
        <ul className="space-y-2 text-sm text-blue-800">
          <li>
            <strong>SearchInput:</strong> Type to search with 300ms debouncing. Click X to clear.
          </li>
          <li>
            <strong>DateRangePicker:</strong> Click to open dropdown. Use presets or select custom
            dates.
          </li>
          <li>
            <strong>MultiSelect:</strong> Click to open dropdown. Select multiple options. Use
            Select All/Deselect All.
          </li>
          <li>
            <strong>RangeSlider:</strong> Drag handles to adjust min/max values. Click Clear to
            reset.
          </li>
        </ul>
      </div>
    </div>
  )
}
