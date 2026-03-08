import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { LineChart } from '../charts/LineChart';
import { SkillData, SkillMetric, TimeRange } from '../../types';

interface SkillChartProps {
  skillData: SkillData;
}

interface TimeRangeSelectorProps {
  selectedRange: TimeRange['type'];
  onRangeChange: (range: TimeRange['type']) => void;
}

const TimeRangeSelector: React.FC<TimeRangeSelectorProps> = ({ selectedRange, onRangeChange }) => {
  const { t } = useTranslation();

  const ranges: TimeRange['type'][] = ['week', 'month', 'quarter', 'year'];

  return (
    <div className="flex gap-2">
      {ranges.map((range) => (
        <button
          key={range}
          onClick={() => onRangeChange(range)}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            selectedRange === range
              ? 'bg-teal-600 text-white'
              : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
          }`}
        >
          {t(`skills.timeRange.${range}`)}
        </button>
      ))}
    </div>
  );
};

export const SkillChart: React.FC<SkillChartProps> = ({ skillData }) => {
  const { t } = useTranslation();
  const [selectedRange, setSelectedRange] = useState<TimeRange['type']>('month');

  const getTimeRangeDates = (rangeType: TimeRange['type']): TimeRange => {
    const end = new Date();
    const start = new Date();

    switch (rangeType) {
      case 'week':
        start.setDate(end.getDate() - 7);
        break;
      case 'month':
        start.setMonth(end.getMonth() - 1);
        break;
      case 'quarter':
        start.setMonth(end.getMonth() - 3);
        break;
      case 'year':
        start.setFullYear(end.getFullYear() - 1);
        break;
    }

    return { type: rangeType, start, end };
  };

  const filterDataByTimeRange = (metrics: SkillMetric[], timeRange: TimeRange): SkillMetric[] => {
    return metrics.filter((metric) => {
      const metricDate = new Date(metric.timestamp);
      return metricDate >= timeRange.start && metricDate <= timeRange.end;
    });
  };

  const detectSignificantImprovements = (metrics: SkillMetric[]): Set<string> => {
    const significantDates = new Set<string>();
    const IMPROVEMENT_THRESHOLD = 10; // 10 point increase is significant

    for (let i = 1; i < metrics.length; i++) {
      const current = metrics[i];
      const previous = metrics[i - 1];
      const improvement = current.level - previous.level;

      if (improvement >= IMPROVEMENT_THRESHOLD) {
        significantDates.add(current.timestamp);
      }
    }

    return significantDates;
  };

  const chartData = useMemo(() => {
    const timeRange = getTimeRangeDates(selectedRange);

    // Collect all metrics from all skill areas
    const allMetrics: Array<{ timestamp: string; skillArea: string; level: number }> = [];

    Object.entries(skillData).forEach(([area, metrics]) => {
      const filteredMetrics = filterDataByTimeRange(metrics, timeRange);
      filteredMetrics.forEach((metric) => {
        allMetrics.push({
          timestamp: metric.timestamp,
          skillArea: area,
          level: metric.level,
        });
      });
    });

    // Group by timestamp
    const groupedByDate = allMetrics.reduce((acc, metric) => {
      const date = new Date(metric.timestamp).toLocaleDateString();
      if (!acc[date]) {
        acc[date] = { date };
      }
      acc[date][metric.skillArea] = metric.level;
      return acc;
    }, {} as Record<string, any>);

    return Object.values(groupedByDate).sort((a, b) =>
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [skillData, selectedRange]);

  const significantImprovements = useMemo(() => {
    const improvements = new Map<string, Set<string>>();

    Object.entries(skillData).forEach(([area, metrics]) => {
      const timeRange = getTimeRangeDates(selectedRange);
      const filteredMetrics = filterDataByTimeRange(metrics, timeRange);
      const sortedMetrics = [...filteredMetrics].sort((a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
      );
      improvements.set(area, detectSignificantImprovements(sortedMetrics));
    });

    return improvements;
  }, [skillData, selectedRange]);

  const hasData = chartData.length > 0;
  const hasSignificantImprovements = Array.from(significantImprovements.values()).some(
    (dates) => dates.size > 0
  );

  if (!hasData) {
    return (
      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-white">{t('skills.progressionChart')}</h3>
          <TimeRangeSelector selectedRange={selectedRange} onRangeChange={setSelectedRange} />
        </div>
        <div className="bg-slate-800/30 border border-slate-700/50 rounded-lg p-8 text-center">
          <svg className="w-16 h-16 text-slate-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className="text-slate-400 font-medium mb-2">{t('skills.insufficientData')}</p>
          <p className="text-slate-500 text-sm">{t('skills.insufficientDataDescription')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-white">{t('skills.progressionChart')}</h3>
        <TimeRangeSelector selectedRange={selectedRange} onRangeChange={setSelectedRange} />
      </div>

      <LineChart
        data={chartData}
        xKey="date"
        yKey={['codeQuality', 'testing', 'architecture', 'security', 'performance']}
        height={400}
        colors={['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']}
        showGrid={true}
        showLegend={true}
      />

      {hasSignificantImprovements && (
        <div className="mt-6 p-4 bg-green-900/30 border border-green-700/50 rounded-lg">
          <div className="flex items-start gap-3">
            <svg className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            <div>
              <h4 className="font-semibold text-green-300 mb-2">{t('skills.significantImprovements')}</h4>
              <ul className="space-y-1">
                {Array.from(significantImprovements.entries()).map(([area, dates]) => {
                  if (dates.size === 0) return null;
                  return (
                    <li key={area} className="text-sm text-green-400">
                      <span className="font-medium">{t(`skills.${area}`)}</span>: {dates.size} {t('skills.improvementEvents')}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center gap-4 text-sm text-slate-400">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-600"></div>
          <span>{t('skills.codeQuality')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-600"></div>
          <span>{t('skills.testing')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-yellow-600"></div>
          <span>{t('skills.architecture')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-600"></div>
          <span>{t('skills.security')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-purple-600"></div>
          <span>{t('skills.performance')}</span>
        </div>
      </div>
    </div>
  );
};
