import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { SyncProvider } from './contexts/SyncContext'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SyncProvider>
          <div className="min-h-screen bg-gray-50">
            <div className="container mx-auto px-4 py-8">
              <h1 className="text-4xl font-bold text-primary-600">
                CodePartner Web Dashboard
              </h1>
              <p className="mt-4 text-gray-600">
                Welcome to the CodePartner Web Dashboard. This application is currently under
                development.
              </p>
            </div>
          </div>
        </SyncProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
