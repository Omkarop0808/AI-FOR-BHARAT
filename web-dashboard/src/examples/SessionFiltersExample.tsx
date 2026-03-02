import { useState } from 'react'
import { SessionList } from '../components/sessions/SessionList'
import { Session } from '../types'

/**
 * SessionFiltersExample
 * 
 * Demonstrates the session filtering functionality implemented in task 8.3
 * 
 * Features demonstrated:
 * - SearchInput for filtering by file name, date, or content
 * - DateRangePicker for date range filtering
 * - RangeSlider for duration filtering
 * - Filter updates within 500ms (debounced search)
 * - Display of filtered result count
 * - Clear filters button to reset all filters
 * 
 * Requirements validated: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
 */
export function SessionFiltersExample() {
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Session Filtering Example
          </h1>
          <p className="text-gray-600">
            This example demonstrates the session filtering functionality implemented in task 8.3.
          </p>
          
          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h2 className="text-sm font-semibold text-blue-900 mb-2">
              Features Implemented:
            </h2>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>✓ Search input with 300ms debouncing (Requirement 3.1)</li>
              <li>✓ Filter by file name, date, or content (Requirement 3.2)</li>
              <li>✓ Date range picker with presets (Requirement 3.3)</li>
              <li>✓ Duration range slider (Requirement 3.4)</li>
              <li>✓ Updates within 500ms of filter changes (Requirement 3.5)</li>
              <li>✓ Displays filtered result count (Requirement 3.6)</li>
              <li>✓ Clear filters button (Requirement 3.7)</li>
            </ul>
          </div>

          <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h2 className="text-sm font-semibold text-yellow-900 mb-2">
              How to Test:
            </h2>
            <ol className="text-sm text-yellow-800 space-y-1 list-decimal list-inside">
              <li>Use the search box to filter sessions by file name or content</li>
              <li>Click the date range picker to filter by date</li>
              <li>Adjust the duration slider to filter by session length</li>
              <li>Observe the result count updates automatically</li>
              <li>Click "Clear Filters" to reset all filters</li>
            </ol>
          </div>
        </div>

        {/* Session List with Filters */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <SessionList
            onSessionClick={(session) => {
              setSelectedSession(session)
              console.log('Session clicked:', session)
            }}
          />
        </div>

        {/* Selected Session Display */}
        {selectedSession && (
          <div className="mt-6 bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Selected Session
            </h2>
            <pre className="bg-gray-50 p-4 rounded overflow-auto text-sm">
              {JSON.stringify(selectedSession, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}

export default SessionFiltersExample
