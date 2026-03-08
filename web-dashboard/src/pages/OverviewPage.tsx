import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { apiService } from '../services/api.service'
import type { Session, Risk, SkillMetric } from '../types'

export function OverviewPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [recentSessions, setRecentSessions] = useState<Session[]>([])
  const [openRisks, setOpenRisks] = useState<Risk[]>([])
  const [skillMetrics, setSkillMetrics] = useState<SkillMetric[]>([])

  useEffect(() => {
    loadOverviewData()
  }, [user])

  const loadOverviewData = async () => {
    if (!user?.userId) return

    try {
      setLoading(true)
      const [sessions, risks, skills] = await Promise.all([
        apiService.getSessions(user.userId).then((data) => data.slice(0, 5)),
        apiService.getRisks(user.userId, { status: ['open'] }).then((data) => data.slice(0, 5)),
        apiService.getSkillMetrics(user.userId),
      ])

      setRecentSessions(sessions)
      setOpenRisks(risks)
      setSkillMetrics(Object.values(skills).flat().slice(0, 5))
    } catch (error) {
      console.error('Failed to load overview data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <LoadingSkeleton />
  }

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Hero Welcome Section */}
      <div className="glass-card p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-teal-500/10 via-cyan-500/5 to-violet-500/10" />
        <div className="relative z-10">
          <p className="text-sm font-medium text-teal-400 mb-1 tracking-wide uppercase">
            Welcome back
          </p>
          <h1 className="text-3xl font-bold text-white mb-2">
            {user?.email ? `Hello, ${user.email.split('@')[0]}` : t('navigation.overview')} 👋
          </h1>
          <p className="text-slate-400 max-w-lg">
            Here's a snapshot of your coding activity, skill progress, and security posture.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Sessions"
          value={recentSessions.length}
          subtitle="Recent coding sessions"
          icon="📝"
          link="/sessions"
          glowClass="stat-glow-teal"
          accentColor="text-teal-400"
          bgAccent="bg-teal-500/10"
        />
        <StatCard
          title="Open Risks"
          value={openRisks.length}
          subtitle="Production risks detected"
          icon="🛡️"
          link="/risks"
          glowClass="stat-glow-rose"
          accentColor="text-rose-400"
          bgAccent="bg-rose-500/10"
          isWarning={openRisks.length > 0}
        />
        <StatCard
          title="Skills"
          value={skillMetrics.length}
          subtitle="Tracked skill areas"
          icon="🎯"
          link="/skills"
          glowClass="stat-glow-purple"
          accentColor="text-violet-400"
          bgAccent="bg-violet-500/10"
        />
        <StatCard
          title="Achievements"
          value="—"
          subtitle="Badges & milestones"
          icon="🏆"
          link="/achievements"
          glowClass="stat-glow-amber"
          accentColor="text-amber-400"
          bgAccent="bg-amber-500/10"
        />
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Sessions */}
        <div className="glass-card p-6">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              Recent Sessions
            </h2>
            <Link
              to="/sessions"
              className="text-teal-400 hover:text-teal-300 text-sm font-medium transition-colors"
            >
              View all →
            </Link>
          </div>
          {recentSessions.length > 0 ? (
            <div className="space-y-3">
              {recentSessions.map((session, idx) => (
                <Link
                  key={session.sessionId}
                  to={`/sessions/${session.sessionId}`}
                  className="flex justify-between items-center p-3 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700/50 hover:border-slate-600 transition-all group"
                  style={{ animationDelay: `${idx * 0.1}s` }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-teal-500/10 flex items-center justify-center text-teal-400 text-sm font-bold">
                      {new Date(session.startTime).getDate()}
                    </div>
                    <div>
                      <p className="font-medium text-slate-200 group-hover:text-white transition-colors">
                        {new Date(session.startTime).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </p>
                      <p className="text-xs text-slate-500">
                        {Math.round(session.duration / 60)} min • {session.filesModified.length} files
                      </p>
                    </div>
                  </div>
                  <span className="text-slate-500 group-hover:text-teal-400 transition-colors text-sm">→</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-slate-500 text-sm">{t('sessions.noSessions')}</p>
              <p className="text-slate-600 text-xs mt-1">Start coding to see your sessions here</p>
            </div>
          )}
        </div>

        {/* Open Risks */}
        <div className="glass-card p-6">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${openRisks.length > 0 ? 'bg-rose-400 animate-pulse' : 'bg-slate-500'}`} />
              Production Risks
            </h2>
            <Link
              to="/risks"
              className="text-teal-400 hover:text-teal-300 text-sm font-medium transition-colors"
            >
              View all →
            </Link>
          </div>
          {openRisks.length > 0 ? (
            <div className="space-y-3">
              {openRisks.map((risk, idx) => (
                <Link
                  key={risk.riskId}
                  to={`/risks/${risk.riskId}`}
                  className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/50 hover:bg-slate-700/50 border border-slate-700/50 hover:border-slate-600 transition-all group"
                  style={{ animationDelay: `${idx * 0.1}s` }}
                >
                  <span className={`badge mt-0.5 ${
                    risk.severity === 'critical' ? 'badge-critical' :
                    risk.severity === 'high' ? 'badge-high' :
                    risk.severity === 'medium' ? 'badge-medium' : 'badge-low'
                  }`}>
                    {risk.severity}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-200 group-hover:text-white truncate transition-colors">
                      {risk.description}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{risk.category}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-4xl mb-3">🎉</div>
              <p className="text-slate-400 text-sm font-medium">All Clear!</p>
              <p className="text-slate-600 text-xs mt-1">{t('risks.noRisks')}</p>
            </div>
          )}
        </div>
      </div>

      {/* Skills Progress */}
      <div className="glass-card p-6">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-violet-400" />
            Skill Progress
          </h2>
          <Link
            to="/skills"
            className="text-teal-400 hover:text-teal-300 text-sm font-medium transition-colors"
          >
            View all →
          </Link>
        </div>
        {skillMetrics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {skillMetrics.map((skill, index) => (
              <div key={index} className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-slate-300">{skill.skillArea}</span>
                  <span className="text-sm font-bold text-gradient">{skill.level}%</span>
                </div>
                <div className="w-full bg-slate-700/50 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-2 rounded-full transition-all duration-1000 ease-out"
                    style={{
                      width: `${skill.level}%`,
                      background: 'linear-gradient(90deg, #14b8a6, #06b6d4, #8b5cf6)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10">
            <p className="text-slate-500 text-sm">{t('skills.noData')}</p>
            <p className="text-slate-600 text-xs mt-1">Skills will be tracked as you code</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ============================================================================
// Sub-components
// ============================================================================

interface StatCardProps {
  title: string
  value: string | number
  subtitle: string
  icon: string
  link: string
  glowClass: string
  accentColor: string
  bgAccent: string
  isWarning?: boolean
}

function StatCard({ title, value, subtitle, icon, link, glowClass, accentColor, bgAccent, isWarning }: StatCardProps) {
  return (
    <Link
      to={link}
      className={`glass-card p-5 group cursor-pointer ${glowClass} ${isWarning ? 'animate-pulse-glow' : ''}`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`w-11 h-11 rounded-xl ${bgAccent} flex items-center justify-center text-xl group-hover:scale-110 transition-transform`}>
          {icon}
        </div>
        <span className={`text-3xl font-extrabold ${accentColor}`}>
          {value}
        </span>
      </div>
      <h3 className="text-sm font-semibold text-slate-300 mb-0.5">{title}</h3>
      <p className="text-xs text-slate-500">{subtitle}</p>
    </Link>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      {/* Hero skeleton */}
      <div className="glass-card p-8">
        <div className="skeleton h-4 w-24 mb-3" />
        <div className="skeleton h-8 w-64 mb-2" />
        <div className="skeleton h-4 w-96" />
      </div>
      {/* Stats skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="glass-card p-5">
            <div className="flex justify-between mb-3">
              <div className="skeleton w-11 h-11 rounded-xl" />
              <div className="skeleton h-8 w-12" />
            </div>
            <div className="skeleton h-4 w-20 mb-1" />
            <div className="skeleton h-3 w-28" />
          </div>
        ))}
      </div>
      {/* Content skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="glass-card p-6">
            <div className="skeleton h-5 w-36 mb-5" />
            {[...Array(3)].map((_, j) => (
              <div key={j} className="skeleton h-16 w-full mb-3 rounded-xl" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
