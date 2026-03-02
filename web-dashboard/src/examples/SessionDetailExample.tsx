import { useState } from 'react'
import { SessionList, SessionDetail } from '../components/sessions'
import { Session } from '../types'

/**
 * Example usage of SessionList and SessionDetail components
 * 
 * This demonstrates how to integrate the SessionDetail modal with SessionList:
 * 1. SessionList displays the list of sessions
 * 2. When a session is clicked, it opens the SessionDetail modal
 * 3. The modal shows full retrospective, metrics, and signals
 */
export function SessionDetailExample() {
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  const handleSessionClick = (session: Session) => {
    setSelectedSession(session)
    setIsDetailOpen(true)
  }

  const handleCloseDetail = () => {
    setIsDetailOpen(false)
    // Optional: clear selected session after modal closes
    setTimeout(() => setSelectedSession(null), 300)
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">
        Coding Sessions
      </h1>
      
      {/* Session List */}
      <SessionList onSessionClick={handleSessionClick} />
      
      {/* Session Detail Modal */}
      {selectedSession && (
        <SessionDetail
          session={selectedSession}
          isOpen={isDetailOpen}
          onClose={handleCloseDetail}
        />
      )}
    </div>
  )
}

export default SessionDetailExample
