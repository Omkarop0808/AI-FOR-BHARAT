import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiService } from '../../services/api.service';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { SkillData, SkillMetric } from '../../types';

interface SkillCardProps {
  title: string;
  level: number;
  trend: 'improving' | 'stable' | 'declining';
  skillArea: string;
}

const SkillCard: React.FC<SkillCardProps> = ({ title, level, trend }) => {
  const { t } = useTranslation();

  const getTrendIcon = () => {
    switch (trend) {
      case 'improving':
        return (
          <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
        );
      case 'declining':
        return (
          <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
          </svg>
        );
      case 'stable':
      default:
        return (
          <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
          </svg>
        );
    }
  };

  const getTrendText = () => {
    switch (trend) {
      case 'improving':
        return t('skills.improving');
      case 'declining':
        return t('skills.declining');
      case 'stable':
      default:
        return t('skills.stable');
    }
  };

  const getTrendColor = () => {
    switch (trend) {
      case 'improving':
        return 'text-green-400';
      case 'declining':
        return 'text-red-400';
      case 'stable':
      default:
        return 'text-slate-400';
    }
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6 hover:bg-slate-700/30 transition-colors">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <div className="flex items-center gap-2">
          {getTrendIcon()}
          <span className={`text-sm font-medium ${getTrendColor()}`}>
            {getTrendText()}
          </span>
        </div>
      </div>

      <div className="mb-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm text-slate-400">{t('skills.level')}</span>
          <span className="text-2xl font-bold text-white">{level}</span>
        </div>
        <div className="w-full bg-slate-700/50 rounded-full h-2">
          <div
            className="bg-teal-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${level}%` }}
          />
        </div>
      </div>

      <p className="text-xs text-slate-500 mt-2">
        {t('skills.outOf100')}
      </p>
    </div>
  );
};

export const SkillDashboard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [skillData, setSkillData] = useState<SkillData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSkillMetrics = async () => {
      if (!user?.userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await apiService.getSkillMetrics(user.userId);
        setSkillData(data);
      } catch (err: any) {
        const errorMessage = apiService.constructor.name === 'APIService'
          ? (apiService.constructor as any).getErrorMessage(err)
          : t('common.error');
        setError(errorMessage);
        showToast(errorMessage, 'error');
        console.error('Failed to fetch skill metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSkillMetrics();
  }, [user?.userId, showToast, t]);

  const getLatestMetric = (metrics: SkillMetric[]): SkillMetric | null => {
    if (!metrics || metrics.length === 0) return null;
    return metrics.reduce((latest, current) =>
      new Date(current.timestamp) > new Date(latest.timestamp) ? current : latest
    );
  };

  const calculateTrend = (metrics: SkillMetric[]): 'improving' | 'stable' | 'declining' => {
    if (!metrics || metrics.length < 2) return 'stable';

    const sortedMetrics = [...metrics].sort((a, b) =>
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    const latest = sortedMetrics[sortedMetrics.length - 1];
    const previous = sortedMetrics[sortedMetrics.length - 2];

    const diff = latest.level - previous.level;
    const threshold = 2; // 2 point change is significant

    if (diff > threshold) return 'improving';
    if (diff < -threshold) return 'declining';
    return 'stable';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500 mx-auto mb-4"></div>
          <p className="text-slate-400">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/30 border border-red-700/50 rounded-lg p-6 text-center">
        <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-red-400 font-medium mb-2">{t('skills.errorLoading')}</p>
        <p className="text-red-500 text-sm">{error}</p>
      </div>
    );
  }

  if (!skillData) {
    return (
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-lg p-6 text-center">
        <svg className="w-12 h-12 text-slate-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-slate-400">{t('skills.noData')}</p>
      </div>
    );
  }

  const skillAreas = [
    { key: 'codeQuality', title: t('skills.codeQuality'), data: skillData.codeQuality },
    { key: 'testing', title: t('skills.testing'), data: skillData.testing },
    { key: 'architecture', title: t('skills.architecture'), data: skillData.architecture },
    { key: 'security', title: t('skills.security'), data: skillData.security },
    { key: 'performance', title: t('skills.performance'), data: skillData.performance },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">{t('skills.title')}</h2>
        <p className="text-sm text-slate-400">{t('skills.overview')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {skillAreas.map(({ key, title, data }) => {
          const latestMetric = getLatestMetric(data);
          const trend = latestMetric?.trend || calculateTrend(data);
          const level = latestMetric?.level || 0;

          return (
            <SkillCard
              key={key}
              title={title}
              level={level}
              trend={trend}
              skillArea={key}
            />
          );
        })}
      </div>
    </div>
  );
};
