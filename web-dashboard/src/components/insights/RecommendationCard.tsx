import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Recommendation } from '../../types';

interface RecommendationCardProps {
  recommendation: Recommendation;
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({ recommendation }) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  const getPriorityColor = (priority: number) => {
    if (priority >= 8) return 'bg-red-900/30 text-red-400 border-red-700/50';
    if (priority >= 5) return 'bg-orange-900/30 text-orange-400 border-orange-700/50';
    return 'bg-yellow-900/30 text-yellow-400 border-yellow-700/50';
  };

  const getPriorityLabel = (priority: number) => {
    if (priority >= 8) return t('insights.highPriority');
    if (priority >= 5) return t('insights.mediumPriority');
    return t('insights.lowPriority');
  };

  return (
    <div className="border border-slate-700/50 rounded-lg p-4 hover:bg-slate-700/30 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`px-2 py-1 rounded text-xs font-medium border ${getPriorityColor(recommendation.priority)}`}>
              {getPriorityLabel(recommendation.priority)}
            </span>
            <span className="text-xs text-slate-500">
              {t('insights.priority')}: {recommendation.priority}/10
            </span>
          </div>
          <h4 className="text-base font-semibold text-white mb-1">{t('insights.skillGap')}</h4>
          <p className="text-slate-300">{recommendation.skillGap}</p>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="ml-4 p-2 rounded-lg bg-slate-700/50 hover:bg-slate-700 transition-colors"
          aria-label={expanded ? t('common.collapse') : t('common.expand')}
        >
          <svg
            className={`w-5 h-5 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {expanded && (
        <div className="mt-4 pt-4 border-t border-slate-700/50 space-y-4">
          {/* Suggested Actions */}
          <div>
            <h5 className="text-sm font-medium text-white mb-2">{t('insights.suggestedActions')}</h5>
            <ul className="space-y-2">
              {recommendation.suggestedActions.map((action, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-slate-300">
                  <svg className="w-5 h-5 text-teal-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                  <span>{action}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          {recommendation.resources.length > 0 && (
            <div>
              <h5 className="text-sm font-medium text-white mb-2">{t('insights.resources')}</h5>
              <div className="space-y-2">
                {recommendation.resources.map((resource, index) => (
                  <a
                    key={index}
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-teal-400 hover:text-teal-300 hover:underline"
                  >
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {resource.type === 'article' && (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      )}
                      {resource.type === 'video' && (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      )}
                      {resource.type === 'documentation' && (
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      )}
                    </svg>
                    <span>{resource.title}</span>
                    <span className="text-xs text-slate-500">({t(`insights.${resource.type}`)})</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
