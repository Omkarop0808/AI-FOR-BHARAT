import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import ErrorBoundary from '../components/ErrorBoundary'
import { useToastContext } from '../contexts/ToastContext'

/**
 * Example component demonstrating ErrorBoundary and Toast usage
 * 
 * This example shows:
 * 1. ErrorBoundary catching React errors
 * 2. Toast notifications for success/error messages
 * 3. Auto-dismiss for success messages (3 seconds)
 * 4. Retry buttons for recoverable errors
 * 
 * Requirements: 14.1, 14.3, 14.5, 14.6
 */

// Component that throws an error for testing
function BuggyComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('This is a test error from BuggyComponent')
  }
  return <div className="p-4 bg-green-100 rounded">Component rendered successfully!</div>
}

function ErrorHandlingExample() {
  const { t } = useTranslation()
  const toast = useToastContext()
  const [shouldThrow, setShouldThrow] = useState(false)

  const handleSuccess = () => {
    // Success messages auto-dismiss after 3 seconds (Requirement 14.6)
    toast.success(t('common.success') + ': Operation completed successfully!')
  }

  const handleError = () => {
    // Error messages with retry button (Requirement 14.3)
    toast.error(t('errors.networkError'), {
      duration: 0, // Don't auto-dismiss errors
      action: {
        label: t('common.retry'),
        onClick: () => {
          console.log('Retry clicked')
          toast.info('Retrying operation...')
        },
      },
    })
  }

  const handleWarning = () => {
    toast.warning('This is a warning message')
  }

  const handleInfo = () => {
    toast.info('This is an informational message')
  }

  const handleTriggerError = () => {
    setShouldThrow(true)
  }

  const handleResetError = () => {
    setShouldThrow(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Error Handling & Toast Examples
        </h1>

        {/* Toast Examples */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Toast Notifications
          </h2>
          <p className="text-gray-600 mb-4">
            Click the buttons below to see different types of toast notifications.
            Success messages will auto-dismiss after 3 seconds.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={handleSuccess}
              className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded transition-colors"
            >
              Show Success
            </button>

            <button
              onClick={handleError}
              className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded transition-colors"
            >
              Show Error
            </button>

            <button
              onClick={handleWarning}
              className="bg-yellow-600 hover:bg-yellow-700 text-white font-medium py-2 px-4 rounded transition-colors"
            >
              Show Warning
            </button>

            <button
              onClick={handleInfo}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition-colors"
            >
              Show Info
            </button>
          </div>
        </div>

        {/* ErrorBoundary Example */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Error Boundary
          </h2>
          <p className="text-gray-600 mb-4">
            Click the button below to trigger a React error. The ErrorBoundary will
            catch it and display a fallback UI with a retry button.
          </p>

          <div className="mb-4">
            <button
              onClick={handleTriggerError}
              className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded transition-colors mr-2"
            >
              Trigger Error
            </button>

            <button
              onClick={handleResetError}
              className="bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded transition-colors"
            >
              Reset
            </button>
          </div>

          {/* ErrorBoundary wraps the buggy component */}
          <ErrorBoundary
            onError={(error, errorInfo) => {
              console.log('ErrorBoundary caught error:', error, errorInfo)
            }}
          >
            <BuggyComponent shouldThrow={shouldThrow} />
          </ErrorBoundary>
        </div>

        {/* Usage Documentation */}
        <div className="bg-white rounded-lg shadow p-6 mt-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            Usage Documentation
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Toast Notifications</h3>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-x-auto">
{`import { useToastContext } from '../contexts/ToastContext'

function MyComponent() {
  const toast = useToastContext()

  // Success (auto-dismisses after 3 seconds)
  toast.success('Operation successful!')

  // Error with retry button
  toast.error('Network error', {
    action: {
      label: 'Retry',
      onClick: () => console.log('Retry')
    }
  })

  // Warning
  toast.warning('Warning message')

  // Info
  toast.info('Info message')
}`}
              </pre>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Error Boundary</h3>
              <pre className="bg-gray-100 p-4 rounded text-sm overflow-x-auto">
{`import ErrorBoundary from '../components/ErrorBoundary'

function App() {
  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // Optional error handler
        console.error(error, errorInfo)
      }}
    >
      <YourComponent />
    </ErrorBoundary>
  )
}`}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ErrorHandlingExample
