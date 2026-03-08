import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiService } from '../../services/api.service';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { Risk, RiskSummary } from '../../types';
import { LineChart } from '../charts/LineChart';

interface SeverityCardProps {
  severity: 'critical' | 'high' | 'medium' | 'low';
  count: number;
}

const SeverityCard: React.FC<SeverityCardProps> = ({ severity, count }) => {
  const { t } = useTranslation();

  const getColor = () => {
    switch (severity) {
      case 'critical':
        return 'bg-red-900/30 text-red-400 border-red-700/50';
      case 'high':
        return 'bg-orange-900/30 text-orange-400 border-orange-700/50';
      case 'medium':
        return 'bg-yellow-900/30 text-yellow-400 border-yellow-700/50';
      case 'low':
        return 'bg-blue-900/30 text-blue-400 border-blue-700/50';
    }
  };

  const getIcon = () => {
    switch (severity) {
      case 'critical':
        return (
          <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        );
      case 'high':
        return (
          <svg className="w-6 h-6 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'medium':
        return (
          <svg className="w-6 h-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'low':
        return (
          <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  return (
    <div className={`rounded-lg border-2 p-6 ${getColor()}`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-medium uppercase">{t(`risks.${severity}`)}</h3>
        {getIcon()}
      </div>
      <p className="text-3xl font-bold">{count}</p>
    </div>
  );
};

export const RiskDashboard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [risks, setRisks] = useState<Risk[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRisks = async () => {
      if (!user?.userId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await apiService.getRisks(user.userId);
        setRisks(data);
      } catch (err: any) {
        const errorMessage = err.message || t('risks.errorLoading');
        setError(errorMessage);
        showToast(errorMessage, 'error');
        console.error('Failed to fetch risks:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchRisks();
  }, [user?.userId, showToast, t]);

  const riskSummary: RiskSummary = {
    critical: risks.filter((r) => r.severity === 'critical').length,
    high: risks.filter((r) => r.severity === 'high').length,
    medium: risks.filter((r) => r.severity === 'medium').length,
    low: risks.filter((r) => r.severity === 'low').length,
    total: risks.length,
  };

  const riskTrendData = React.useMemo(() => {
    // Group risks by detection date
    const dateMap = new Map<string, { critical: number; high: number; medium: number; low: number }>();

    risks.forEach((risk) => {
      const date = new Date(risk.detectionDate).toLocaleDateString();
      const existing = dateMap.get(date) || { critical: 0, high: 0, medium: 0, low: 0 };
      existing[risk.severity]++;
      dateMap.set(date, existing);
    });

    return Array.from(dateMap.entries())
      .map(([date, counts]) => ({
        date,
        ...counts,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-30); // Last 30 days
  }, [risks]);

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
        <p className="text-red-400 font-medium mb-2">{t('risks.errorLoading')}</p>
        <p className="text-red-500 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">{t('risks.title')}</h2>
        <p className="text-sm text-slate-400">{t('risks.overview')}</p>
      </div>

      {/* Risk Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <SeverityCard severity="critical" count={riskSummary.critical} />
        <SeverityCard severity="high" count={riskSummary.high} />
        <SeverityCard severity="medium" count={riskSummary.medium} />
        <SeverityCard severity="low" count={riskSummary.low} />
      </div>

      {/* Total Risks */}
      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">{t('risks.totalRisks')}</h3>
            <p className="text-sm text-slate-400 mt-1">{t('risks.allSeverities')}</p>
          </div>
          <p className="text-4xl font-bold text-white">{riskSummary.total}</p>
        </div>
      </div>

      {/* Risk Trend Chart */}
      {riskTrendData.length > 0 && (
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-4">{t('risks.riskTrends')}</h3>
          <LineChart
            data={riskTrendData}
            xKey="date"
            yKey={['critical', 'high', 'medium', 'low']}
            height={300}
            colors={['#dc2626', '#ea580c', '#eab308', '#3b82f6']}
            showGrid={true}
            showLegend={true}
          />
        </div>
      )}

      {risks.length === 0 && (
        <div className="bg-green-900/30 border border-green-700/50 rounded-lg p-8 text-center">
          <svg className="w-16 h-16 text-green-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-green-400 font-medium mb-2">{t('risks.noRisks')}</p>
          <p className="text-green-500 text-sm">{t('risks.noRisksDescription')}</p>
        </div>
      )}
    </div>
  );
};
