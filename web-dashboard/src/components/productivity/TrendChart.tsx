import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { LineChart } from '../charts/LineChart';
import { BarChart } from '../charts/BarChart';
import { TrendData } from '../../types';

interface TrendChartProps {
  trends: {
    commits: TrendData[];
    filesModified: TrendData[];
    linesChanged: TrendData[];
  };
}

type ViewType = 'daily' | 'weekly' | 'monthly';
type ChartType = 'line' | 'bar';

export const TrendChart: React.FC<TrendChartProps> = ({ trends }) => {
  const { t } = useTranslation();
  const [viewType, setViewType] = useState<ViewType>('daily');
  const [chartType, setChartType] = useState<ChartType>('line');

  const aggregateData = (data: TrendData[], view: ViewType): TrendData[] => {
    if (view === 'daily') {
      return data;
    }

    const aggregated = new Map<string, number>();

    data.forEach((item) => {
      const date = new Date(item.date);
      let key: string;

      if (view === 'weekly') {
        // Get week number
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        key = weekStart.toISOString().split('T')[0];
      } else {
        // Monthly
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }

      aggregated.set(key, (aggregated.get(key) || 0) + item.value);
    });

    return Array.from(aggregated.entries())
      .map(([date, value]) => ({ date, value }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const chartData = useMemo(() => {
    const aggregatedCommits = aggregateData(trends.commits, viewType);
    const aggregatedFiles = aggregateData(trends.filesModified, viewType);
    const aggregatedLines = aggregateData(trends.linesChanged, viewType);

    // Merge all data by date
    const dateMap = new Map<string, any>();

    aggregatedCommits.forEach((item) => {
      dateMap.set(item.date, { date: item.date, commits: item.value });
    });

    aggregatedFiles.forEach((item) => {
      const existing = dateMap.get(item.date) || { date: item.date };
      dateMap.set(item.date, { ...existing, filesModified: item.value });
    });

    aggregatedLines.forEach((item) => {
      const existing = dateMap.get(item.date) || { date: item.date };
      dateMap.set(item.date, { ...existing, linesChanged: item.value });
    });

    return Array.from(dateMap.values()).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [trends, viewType]);

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);

    if (viewType === 'daily') {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else if (viewType === 'weekly') {
      return `Week of ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }
  };

  const formattedData = useMemo(() => {
    return chartData.map((item) => ({
      ...item,
      date: formatDate(item.date),
    }));
  }, [chartData, viewType]);

  if (!trends || chartData.length === 0) {
    return (
      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">{t('productivity.trends')}</h3>
        <div className="bg-slate-800/30 border border-slate-700/50 rounded-lg p-8 text-center">
          <svg className="w-16 h-16 text-slate-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className="text-slate-400 font-medium mb-2">{t('productivity.noTrendData')}</p>
          <p className="text-slate-500 text-sm">{t('productivity.noTrendDataDescription')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-white">{t('productivity.trends')}</h3>

        <div className="flex gap-4">
          {/* View Type Selector */}
          <div className="flex gap-2">
            {(['daily', 'weekly', 'monthly'] as ViewType[]).map((view) => (
              <button
                key={view}
                onClick={() => setViewType(view)}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                  viewType === view
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {t(`productivity.${view}`)}
              </button>
            ))}
          </div>

          {/* Chart Type Selector */}
          <div className="flex gap-2">
            <button
              onClick={() => setChartType('line')}
              className={`p-2 rounded transition-colors ${
                chartType === 'line'
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
              }`}
              title={t('productivity.lineChart')}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
              </svg>
            </button>
            <button
              onClick={() => setChartType('bar')}
              className={`p-2 rounded transition-colors ${
                chartType === 'bar'
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-700/50 text-slate-300 hover:bg-slate-700'
              }`}
              title={t('productivity.barChart')}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {chartType === 'line' ? (
        <LineChart
          data={formattedData}
          xKey="date"
          yKey={['commits', 'filesModified', 'linesChanged']}
          height={400}
          colors={['#3b82f6', '#10b981', '#f59e0b']}
          showGrid={true}
          showLegend={true}
        />
      ) : (
        <BarChart
          data={formattedData}
          xKey="date"
          yKey={['commits', 'filesModified', 'linesChanged']}
          height={400}
          colors={['#3b82f6', '#10b981', '#f59e0b']}
          showGrid={true}
          showLegend={true}
        />
      )}

      <div className="mt-4 flex items-center gap-4 text-sm text-slate-400">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-600"></div>
          <span>{t('productivity.commits')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-600"></div>
          <span>{t('productivity.filesModified')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-yellow-600"></div>
          <span>{t('productivity.linesChanged')}</span>
        </div>
      </div>
    </div>
  );
};
