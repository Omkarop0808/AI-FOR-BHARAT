import React from 'react';
import { useTranslation } from 'react-i18next';
import { Achievement } from '../../types';

interface AchievementCardProps {
  achievement: Achievement;
}

export const AchievementCard: React.FC<AchievementCardProps> = ({ achievement }) => {
  const { t } = useTranslation();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getCategoryColor = (category: Achievement['category']) => {
    switch (category) {
      case 'sessions':
        return 'bg-blue-900/30 text-blue-400';
      case 'skills':
        return 'bg-purple-900/30 text-purple-400';
      case 'quality':
        return 'bg-green-900/30 text-green-400';
      case 'consistency':
        return 'bg-orange-900/30 text-orange-400';
    }
  };

  return (
    <div
      className={`rounded-lg border-2 p-6 transition-all ${
        achievement.earned
          ? 'bg-slate-800/50 border-green-700/50 hover:bg-slate-700/50'
          : 'bg-slate-800/30 border-slate-700/50 opacity-75'
      }`}
    >
      {/* Icon and Status */}
      <div className="flex items-start justify-between mb-4">
        <div
          className={`text-4xl ${achievement.earned ? '' : 'grayscale opacity-50'}`}
          role="img"
          aria-label={achievement.title}
        >
          {achievement.icon}
        </div>
        {achievement.earned ? (
          <div className="flex items-center gap-1 px-2 py-1 bg-green-900/30 text-green-400 rounded-full text-xs font-medium">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>{t('achievements.earned')}</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 px-2 py-1 bg-slate-700/50 text-slate-400 rounded-full text-xs font-medium">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
            <span>{t('achievements.locked')}</span>
          </div>
        )}
      </div>

      {/* Category Badge */}
      <div className="mb-3">
        <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(achievement.category)}`}>
          {t(`achievements.categories.${achievement.category}`)}
        </span>
      </div>

      {/* Title and Description */}
      <h4 className="text-lg font-semibold text-white mb-2">{achievement.title}</h4>
      <p className="text-sm text-slate-400 mb-4">{achievement.description}</p>

      {/* Earned Date */}
      {achievement.earned && achievement.earnedDate && (
        <p className="text-xs text-green-400 font-medium mb-4">
          {t('achievements.earnedDate', { date: formatDate(achievement.earnedDate) })}
        </p>
      )}

      {/* Progress Bar (for locked achievements) */}
      {!achievement.earned && achievement.progress > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-slate-300">{t('achievements.progress')}</span>
            <span className="text-xs font-medium text-slate-300">{achievement.progress}%</span>
          </div>
          <div className="w-full bg-slate-700/50 rounded-full h-2">
            <div
              className="bg-teal-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${achievement.progress}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Requirements */}
      <div className="border-t border-slate-700/50 pt-4">
        <h5 className="text-xs font-semibold text-slate-300 uppercase mb-2">{t('achievements.requirements')}</h5>
        <ul className="space-y-2">
          {achievement.requirements.map((req, index) => (
            <li key={index} className="flex items-start gap-2 text-sm">
              {req.completed ? (
                <svg className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-slate-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
              <div className="flex-1">
                <p className={req.completed ? 'text-white' : 'text-slate-400'}>{req.description}</p>
                {!req.completed && req.target > 0 && (
                  <p className="text-xs text-slate-500 mt-1">
                    {req.current} / {req.target}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
