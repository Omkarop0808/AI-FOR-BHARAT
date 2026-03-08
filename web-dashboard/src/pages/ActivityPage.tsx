import { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'

interface Activity {
  id: string
  type: 'coding' | 'get_help' | 'voice_explanation' | 'error' | 'session'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>
  timestamp: string
}

export function ActivityPage() {
  const { user } = useAuth()
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadActivities()
    // Poll for new activities every 10 seconds
    const interval = setInterval(loadActivities, 10000)
    return () => clearInterval(interval)
  }, [user])

  const loadActivities = () => {
    if (!user?.userId) return
    try {
      // TODO: Replace with real API when backend supports it
      const stored = localStorage.getItem(`codepartner_activities_${user.userId}`)
      const data: Activity[] = stored ? JSON.parse(stored) : []
      // Sort by most recent first
      data.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      setActivities(data)
    } catch {
      setActivities([])
    } finally {
      setLoading(false)
    }
  }

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'coding': return { emoji: '\uD83D\uDFE2', label: 'Currently coding in' }
      case 'get_help': return { emoji: '\uD83D\uDCA1', label: 'Get Help used' }
      case 'voice_explanation': return { emoji: '\uD83C\uDF99\uFE0F', label: 'Voice explanation' }
      case 'error': return { emoji: '\u26A0\uFE0F', label: 'Error caught' }
      case 'session': return { emoji: '\uD83D\uDD50', label: 'Session' }
      default: return { emoji: '\uD83D\uDCCC', label: 'Activity' }
    }
  }

  const formatTime = (ts: string) => {
    const date = new Date(ts)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    const diffHours = Math.floor(diffMins / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    return date.toLocaleDateString()
  }

  const renderActivityContent = (activity: Activity) => {
    const { type, data } = activity
    switch (type) {
      case 'coding':
        return (
          <div>
            <span className="text-slate-200">{data.filename}</span>
            <span className="text-slate-500 ml-2">({data.language})</span>
          </div>
        )
      case 'get_help':
        return (
          <div>
            <div className="text-slate-200">
              {data.question || `Help in ${data.functionName}`}
            </div>
            {data.aiResponse && (
              <div className="text-slate-400 text-xs mt-1 line-clamp-2">{data.aiResponse}</div>
            )}
          </div>
        )
      case 'voice_explanation':
        return (
          <div>
            <div className="text-slate-200">{data.summary || 'Code explanation'}</div>
            {data.language && (
              <span className="text-slate-500 text-xs">Language: {data.language}</span>
            )}
          </div>
        )
      case 'error':
        return (
          <div>
            <div className="text-red-300">{data.error}</div>
            {data.suggestion && (
              <div className="text-green-400 text-xs mt-1">{data.suggestion}</div>
            )}
          </div>
        )
      case 'session':
        return (
          <div>
            <span className="text-slate-200">
              {data.action === 'start' ? 'Session started' : 'Session ended'}
            </span>
            {data.duration && (
              <span className="text-slate-500 ml-2">
                ({Math.round(data.duration / 60)} min)
              </span>
            )}
          </div>
        )
      default:
        return <div className="text-slate-300">{JSON.stringify(data)}</div>
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-up">
        <div className="glass-card p-6">
          <div className="skeleton h-6 w-48 mb-4" />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="skeleton h-16 w-full mb-3 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="glass-card p-6">
        <h1 className="text-2xl font-bold text-white mb-2">Activity Feed</h1>
        <p className="text-slate-400">
          Real-time activity from your VS Code extension. Connect your extension using the token
          from Settings.
        </p>
      </div>

      {/* Activity List */}
      <div className="glass-card p-6">
        {activities.length > 0 ? (
          <div className="space-y-3">
            {activities.map((activity) => {
              const icon = getActivityIcon(activity.type)
              return (
                <div
                  key={activity.id}
                  className="flex items-start gap-4 p-4 rounded-xl bg-slate-800/50 border border-slate-700/50 hover:bg-slate-700/30 transition-all"
                >
                  <div className="text-2xl flex-shrink-0 mt-0.5">{icon.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-teal-400 uppercase tracking-wide">
                        {icon.label}
                      </span>
                      <span className="text-xs text-slate-600">|</span>
                      <span className="text-xs text-slate-500">
                        {formatTime(activity.timestamp)}
                      </span>
                    </div>
                    {renderActivityContent(activity)}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">{'\uD83D\uDCE1'}</div>
            <h3 className="text-lg font-semibold text-slate-300 mb-2">No activity yet</h3>
            <p className="text-slate-500 max-w-md mx-auto">
              To see activity here, go to Settings, copy your User Token, and paste it into your VS
              Code extension settings under &quot;AI for Bharat User Token&quot;.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
