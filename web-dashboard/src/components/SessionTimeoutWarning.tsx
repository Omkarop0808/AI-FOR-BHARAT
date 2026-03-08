interface SessionTimeoutWarningProps {
  onExtend: () => void
  onDismiss: () => void
}

export function SessionTimeoutWarning({ onExtend, onDismiss }: SessionTimeoutWarningProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-md mx-4">
        <div className="flex items-center mb-4">
          <span className="text-3xl mr-3">⏰</span>
          <h2 className="text-xl font-bold text-gray-900">Session Timeout Warning</h2>
        </div>
        <p className="text-gray-600 mb-6">
          Your session will expire in 5 minutes due to inactivity. Would you like to extend your
          session?
        </p>
        <div className="flex space-x-3">
          <button
            onClick={onExtend}
            className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 transition-colors"
          >
            Extend Session
          </button>
          <button
            onClick={onDismiss}
            className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  )
}
