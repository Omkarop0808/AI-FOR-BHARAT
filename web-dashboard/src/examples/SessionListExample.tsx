import { useState } from 'react'
import { SessionList } from '../components/sessions/SessionList'
import { Session } from '../types'
import { ToastContainer } from '../components/Toast'
import { useToast } from '../hooks/useToast'

/**
 * Example usage of SessionList component
 * 
 * This example demonstrates:
 * - Basic SessionList rendering
 * - Handling session clicks
 * - Integration with Toast notifications
 */
export function SessionListExample() {
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)
  const { messages, removeToast } = useToast()

  const handleSessionClick = (session: Session) => {
    setSelectedSession(session)
    console.log('Session clicked:', session)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Session List Example
        </h1>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Your Coding Sessions
          </h2>
          
          <SessionList onSessionClick={handleSessionClick} />
        </div>

        {/* Display selected session details */}
        {selectedSession && (
          <div className="mt-6 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Selected Session Details
            </h2>
            <div className="space-y-2">
              <p>
                <span className="font-medium">Session ID:</span>{' '}
                {selectedSession.sessionId}
              </p>
              <p>
                <span className="font-medium">Summary:</span>{' '}
                {selectedSession.summary}
              </p>
              <p>
                <span className="font-medium">Duration:</span>{' '}
                {Math.floor(selectedSession.duration / 60)} minutes
              </p>
              <p>
                <span className="font-medium">Files Modified:</span>{' '}
                {selectedSession.filesModified.length}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Toast notifications */}
      <ToastContainer messages={messages} onClose={removeToast} />
    </div>
  )
}

export default SessionListExample
