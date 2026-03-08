import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiService } from '../../services/api.service';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { LearningInsight, Recommendation } from '../../types';
import { RecommendationCard } from './RecommendationCard';

export const InsightsDashboard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [insights, setInsights] = useState<LearningInsight[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    const fetchData = async () => {
      if (!user?.userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const [insightsData, recommendationsData] = await Promise.all([
          apiService.getInsights(user.userId),
          apiService.getRecommendations(user.userId),
        ]);
        setInsights(insightsData);
        setRecommendations(recommendationsData);
      } catch (err: any) {
        const errorMessage = err.message || t('insights.errorLoading');
        setError(errorMessage);
        showToast(errorMessage, 'error');
        console.error('Failed to fetch insights:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user?.userId, showToast, t]);

  const handleSaveInsight = async (insightId: string) => {
    try {
      await apiService.saveInsight(insightId);
      setInsights((prev) =>
        prev.map((insight) =>
          insight.insightId === insightId ? { ...insight, saved: true } : insight
        )
      );
      showToast(t('insights.insightSaved'), 'success');
    } catch (error: any) {
      console.error('Failed to save insight:', error);
      showToast(error.message || t('insights.saveFailed'), 'error');
    }
  };

  const categories = [
    { value: 'all', label: t('insights.allCategories') },
    { value: 'testing', label: t('insights.testing') },
    { value: 'architecture', label: t('insights.architecture') },
    { value: 'performance', label: t('insights.performance') },
    { value: 'security', label: t('insights.security') },
  ];

  const filteredInsights =
    selectedCategory === 'all'
      ? insights
      : insights.filter((insight) => insight.category === selectedCategory);

  const insightsByCategory = {
    testing: insights.filter((i) => i.category === 'testing').length,
    architecture: insights.filter((i) => i.category === 'architecture').length,
    performance: insights.filter((i) => i.category === 'performance').length,
    security: insights.filter((i) => i.category === 'security').length,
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
        <p className="text-red-400 font-medium mb-2">{t('insights.errorLoading')}</p>
        <p className="text-red-500 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">{t('insights.title')}</h2>
        <p className="text-sm text-slate-400">{t('insights.overview')}</p>
      </div>

      {/* Category Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-blue-900/30 border border-blue-700/50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-blue-300">{t('insights.testing')}</h3>
            <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
          <p className="text-2xl font-bold text-blue-300 mt-2">{insightsByCategory.testing}</p>
        </div>
        <div className="bg-purple-900/30 border border-purple-700/50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-purple-300">{t('insights.architecture')}</h3>
            <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <p className="text-2xl font-bold text-purple-300 mt-2">{insightsByCategory.architecture}</p>
        </div>
        <div className="bg-green-900/30 border border-green-700/50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-green-300">{t('insights.performance')}</h3>
            <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <p className="text-2xl font-bold text-green-300 mt-2">{insightsByCategory.performance}</p>
        </div>
        <div className="bg-red-900/30 border border-red-700/50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-red-300">{t('insights.security')}</h3>
            <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <p className="text-2xl font-bold text-red-300 mt-2">{insightsByCategory.security}</p>
        </div>
      </div>

      {/* Recommendations Section */}
      {recommendations.length > 0 && (
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-4">{t('insights.recommendations')}</h3>
          <div className="space-y-4">
            {recommendations.map((recommendation) => (
              <RecommendationCard key={recommendation.recommendationId} recommendation={recommendation} />
            ))}
          </div>
        </div>
      )}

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

      {/* Insights List */}
      <div className="space-y-4">
        {filteredInsights.length === 0 ? (
          <div className="bg-slate-800/30 border border-slate-700/50 rounded-lg p-8 text-center">
            <svg className="w-12 h-12 text-slate-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            <p className="text-slate-400">{t('insights.noInsights')}</p>
          </div>
        ) : (
          filteredInsights.map((insight) => (
            <div key={insight.insightId} className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-1 rounded text-xs font-medium bg-blue-900/30 text-blue-400">
                      {t(`insights.${insight.category}`)}
                    </span>
                    {insight.frequency > 1 && (
                      <span className="px-2 py-1 rounded text-xs font-medium bg-slate-700/50 text-slate-300">
                        {t('insights.frequency')}: {insight.frequency}x
                      </span>
                    )}
                  </div>
                  <h4 className="text-lg font-semibold text-white mb-2">{insight.title}</h4>
                  <p className="text-slate-300">{insight.description}</p>
                </div>
                <button
                  onClick={() => handleSaveInsight(insight.insightId)}
                  disabled={insight.saved}
                  className={`ml-4 p-2 rounded-lg transition-colors ${
                    insight.saved
                      ? 'bg-green-900/30 text-green-400 cursor-not-allowed'
                      : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700'
                  }`}
                  title={insight.saved ? t('insights.saved') : t('insights.saveInsight')}
                >
                  <svg className="w-5 h-5" fill={insight.saved ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                  </svg>
                </button>
              </div>
              {insight.resources.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-700/50">
                  <h5 className="text-sm font-medium text-white mb-2">{t('insights.resources')}</h5>
                  <div className="space-y-2">
                    {insight.resources.map((resource, index) => (
                      <a
                        key={index}
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm text-teal-400 hover:text-teal-300"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                        {resource.title} ({t(`insights.${resource.type}`)})
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
