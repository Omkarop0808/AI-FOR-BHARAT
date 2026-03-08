import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Heatmap } from '../charts/Heatmap';
import { ActivityData } from '../../types';

interface ActivityHeatmapProps {
  data: ActivityData[];
}

export const ActivityHeatmap: React.FC<ActivityHeatmapProps> = ({ data }) => {
  const { t } = useTranslation();

  const peakPeriods = useMemo(() => {
    if (!data || data.length === 0) return [];

    // Find periods with intensity > 0.75 (high activity)
    const peaks = data
      .filter((d) => d.intensity > 0.75)
      .sort((a, b) => b.intensity - a.intensity)
      .slice(0, 3); // Top 3 peak periods

    return peaks;
  }, [data]);

  const formatHour = (hour: number): string => {
    if (hour === 0) return '12AM';
    if (hour === 12) return '12PM';
    if (hour < 12) return `${hour}AM`;
    return `${hour - 12}PM`;
  };

  const handleCellClick = (day: string, hour: number) => {
    const cellData = data.find((d) => d.day === day && d.hour === hour);
    if (cellData && cellData.intensity > 0) {
      console.log(`Activity on ${day} at ${formatHour(hour)}: ${(cellData.intensity * 100).toFixed(0)}%`);
    }
  };

  if (!data || data.length === 0) {
    return (
      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">{t('productivity.activityHeatmap')}</h3>
        <div className="bg-slate-800/30 border border-slate-700/50 rounded-lg p-8 text-center">
          <svg className="w-16 h-16 text-slate-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-slate-400 font-medium mb-2">{t('productivity.noActivityData')}</p>
          <p className="text-slate-500 text-sm">{t('productivity.noActivityDataDescription')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-6">
      <div className="mb-6">
        <h3 className="text-xl font-semibold text-white mb-2">{t('productivity.activityHeatmap')}</h3>
        <p className="text-sm text-slate-400">{t('productivity.activityHeatmapDescription')}</p>
      </div>

      <Heatmap data={data} onCellClick={handleCellClick} />

      {peakPeriods.length > 0 && (
        <div className="mt-6 p-4 bg-blue-900/30 border border-blue-700/50 rounded-lg">
          <div className="flex items-start gap-3">
            <svg className="w-6 h-6 text-blue-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            <div className="flex-1">
              <h4 className="font-semibold text-blue-300 mb-2">{t('productivity.peakProductivityPeriods')}</h4>
              <ul className="space-y-1">
                {peakPeriods.map((period, index) => (
                  <li key={index} className="text-sm text-blue-400">
                    <span className="font-medium">{period.day}</span> at{' '}
                    <span className="font-medium">{formatHour(period.hour)}</span> -{' '}
                    {(period.intensity * 100).toFixed(0)}% activity
                  </li>
                ))}
              </ul>
              <p className="text-xs text-blue-500 mt-2">{t('productivity.peakPeriodsHint')}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
