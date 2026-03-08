import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiService } from '../../services/api.service';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Achievement, AchievementSummary } from '../../types';
import { AchievementCard } from './AchievementCard';

export const AchievementsDashboard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    const fetchAchievements = async () => {
      if (!user?.userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await apiService.getAchievements(user.userId);
        setAchievements(data);
      } catch (err: any) {
        const errorMessage = err.message || t('achievements.errorLoading');
        setError(errorMessage);
        showToast(errorMessage, 'error');
        console.error('Failed to fetch achievements:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAchievements();
  }, [user?.userId, showToast, t]);

  const summary: AchievementSummary = {
    totalAchievements: achievements.length,
    earnedAchievements: achievements.filter((a) => a.earned).length,
    completionPercentage:
      achievements.length > 0
        ? Math.round((achievements.filter((a) => a.earned).length / achievements.length) * 100)
        : 0,
    byCategory: {
      sessions: achievements.filter((a) => a.category === 'sessions').length,
      skills: achievements.filter((a) => a.category === 'skills').length,
      quality: achievements.filter((a) => a.category === 'quality').length,
      consistency: achievements.filter((a) => a.category === 'consistency').length,
    },
  };

  const categories = [
    { value: 'all', label: t('achievements.allCategories') },
    { value: 'sessions', label: t('achievements.categories.sessions') },
    { value: 'skills', label: t('achievements.categories.skills') },
    { value: 'quality', label: t('achievements.categories.quality') },
    { value: 'consistency', label: t('achievements.categories.consistency') },
  ];

  const filteredAchievements =
    selectedCategory === 'all'
      ? achievements
      : achievements.filter((achievement) => achievement.category === selectedCategory);

  const earnedAchievements = filteredAchievements.filter((a) => a.earned);
  const lockedAchievements = filteredAchievements.filter((a) => !a.earned);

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
        <p className="text-red-400 font-medium mb-2">{t('achievements.errorLoading')}</p>
        <p className="text-red-500 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">{t('achievements.title')}</h2>
        <p className="text-sm text-slate-400">{t('achievements.overview')}</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium uppercase opacity-90">{t('achievements.totalAchievements')}</h3>
            <svg className="w-6 h-6 opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
          </div>
          <p className="text-4xl font-bold">{summary.totalAchievements}</p>
        </div>

        <div className="bg-gradient-to-br from-green-600 to-green-700 rounded-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium uppercase opacity-90">{t('achievements.earned')}</h3>
            <svg className="w-6 h-6 opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-4xl font-bold">{summary.earnedAchievements}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium uppercase opacity-90">{t('achievements.completion')}</h3>
            <svg className="w-6 h-6 opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="text-4xl font-bold">{summary.completionPercentage}%</p>
        </div>

        <div className="bg-gradient-to-br from-orange-600 to-orange-700 rounded-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium uppercase opacity-90">{t('achievements.locked')}</h3>
            <svg className="w-6 h-6 opacity-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <p className="text-4xl font-bold">{summary.totalAchievements - summary.earnedAchievements}</p>
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">{t('achievements.byCategory')}</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(summary.byCategory).map(([category, count]) => (
            <div key={category} className="text-center p-4 bg-slate-800/30 rounded-lg">
              <p className="text-2xl font-bold text-white">{count}</p>
              <p className="text-sm text-slate-400 mt-1">{t(`achievements.categories.${category}`)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Category Filter */}
      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-4">
        <div className="flex items-center gap-2 flex-wrap">
          {categories.map((category) => (
            <button
              key={category.value}
              onClick={() => setSelectedCategory(category.value)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedCategory === category.value
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>
      </div>

      {/* Earned Achievements */}
      {earnedAchievements.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">
            {t('achievements.earned')} ({earnedAchievements.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {earnedAchievements.map((achievement) => (
              <AchievementCard key={achievement.achievementId} achievement={achievement} />
            ))}
          </div>
        </div>
      )}

      {/* Locked Achievements */}
      {lockedAchievements.length > 0 && (
        <div>
          <h3 className="text-xl font-semibold text-white mb-4">
            {t('achievements.locked')} ({lockedAchievements.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lockedAchievements.map((achievement) => (
              <AchievementCard key={achievement.achievementId} achievement={achievement} />
            ))}
          </div>
        </div>
      )}

      {achievements.length === 0 && (
        <div className="bg-slate-800/30 border border-slate-700/50 rounded-lg p-8 text-center">
          <svg className="w-12 h-12 text-slate-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
          <p className="text-slate-400">{t('achievements.noAchievements')}</p>
        </div>
      )}
    </div>
  );
};
