import React from 'react';
import { ActivityData } from '../../types';

interface HeatmapProps {
  data: ActivityData[];
  colorScale?: string[];
  onCellClick?: (day: string, hour: number) => void;
}

const DEFAULT_COLOR_SCALE = [
  '#1e293b', // 0 - no activity (slate-800)
  '#134e4a', // 1 - low activity (teal-900)
  '#0f766e', // 2 - medium activity (teal-700)
  '#14b8a6', // 3 - high activity (teal-500)
  '#2dd4bf', // 4 - very high activity (teal-400)
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

export const Heatmap: React.FC<HeatmapProps> = ({
  data,
  colorScale = DEFAULT_COLOR_SCALE,
  onCellClick,
}) => {
  const getIntensityColor = (intensity: number): string => {
    if (intensity === 0) return colorScale[0];
    if (intensity <= 0.25) return colorScale[1];
    if (intensity <= 0.5) return colorScale[2];
    if (intensity <= 0.75) return colorScale[3];
    return colorScale[4];
  };

  const getCellData = (day: string, hour: number): ActivityData | undefined => {
    return data.find((d) => d.day === day && d.hour === hour);
  };

  const formatHour = (hour: number): string => {
    if (hour === 0) return '12AM';
    if (hour === 12) return '12PM';
    if (hour < 12) return `${hour}AM`;
    return `${hour - 12}PM`;
  };

  return (
    <div className="w-full overflow-x-auto">
      <div className="inline-block min-w-full">
        <div className="flex">
          {/* Hour labels column */}
          <div className="flex flex-col">
            <div className="h-8"></div> {/* Spacer for day labels */}
            {HOURS.map((hour) => (
              <div
                key={hour}
                className="h-6 flex items-center justify-end pr-2 text-xs text-slate-400"
                style={{ minWidth: '50px' }}
              >
                {hour % 3 === 0 ? formatHour(hour) : ''}
              </div>
            ))}
          </div>

          {/* Heatmap grid */}
          <div className="flex-1">
            {/* Day labels row */}
            <div className="flex mb-1">
              {DAYS.map((day) => (
                <div
                  key={day}
                  className="flex-1 text-center text-xs font-medium text-slate-300"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Grid rows */}
            {HOURS.map((hour) => (
              <div key={hour} className="flex gap-1 mb-1">
                {DAYS.map((day) => {
                  const cellData = getCellData(day, hour);
                  const intensity = cellData?.intensity || 0;
                  const color = getIntensityColor(intensity);

                  return (
                    <div
                      key={`${day}-${hour}`}
                      className={`flex-1 h-5 rounded ${
                        onCellClick ? 'cursor-pointer hover:opacity-80' : ''
                      } transition-opacity`}
                      style={{ backgroundColor: color }}
                      onClick={() => onCellClick?.(day, hour)}
                      title={`${day} ${formatHour(hour)}: ${(intensity * 100).toFixed(0)}% activity`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-end gap-2 mt-4 text-xs text-slate-400">
          <span>Less</span>
          {colorScale.map((color, index) => (
            <div
              key={index}
              className="w-4 h-4 rounded"
              style={{ backgroundColor: color }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
};
