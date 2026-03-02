import React, { useRef } from 'react';
import { ExportService } from '../components/export';
import { LineChart } from '../components/charts/LineChart';

/**
 * Example component demonstrating export functionality
 */
export const ExportExample: React.FC = () => {
  const chartRef = useRef<HTMLDivElement>(null);

  // Sample data
  const sampleData = [
    {
      sessionId: 'session-1',
      startTime: '2024-01-15T10:00:00Z',
      duration: 3600,
      filesModified: ['app.ts', 'utils.ts'],
      linesAdded: 150,
      linesDeleted: 45,
    },
    {
      sessionId: 'session-2',
      startTime: '2024-01-16T14:30:00Z',
      duration: 5400,
      filesModified: ['components.tsx', 'styles.css'],
      linesAdded: 220,
      linesDeleted: 80,
    },
    {
      sessionId: 'session-3',
      startTime: '2024-01-17T09:15:00Z',
      duration: 4200,
      filesModified: ['api.ts', 'types.ts', 'tests.ts'],
      linesAdded: 180,
      linesDeleted: 60,
    },
  ];

  // Sample chart data
  const chartData = [
    { date: '2024-01-15', value: 150 },
    { date: '2024-01-16', value: 220 },
    { date: '2024-01-17', value: 180 },
  ];

  const metadata = {
    exportDate: new Date().toISOString(),
    userId: 'user-123',
    dateRange: {
      start: '2024-01-15',
      end: '2024-01-17',
    },
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Export Example</h1>

      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Sample Chart</h2>
        <div ref={chartRef} className="bg-white p-4 rounded-lg shadow">
          <LineChart
            data={chartData}
            xKey="date"
            yKey="value"
            title="Lines Added Over Time"
            height={300}
          />
        </div>
      </div>

      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Sample Data</h2>
        <div className="bg-white p-4 rounded-lg shadow overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Session ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Start Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Duration
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Files Modified
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Lines Added
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Lines Deleted
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {sampleData.map((session) => (
                <tr key={session.sessionId}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {session.sessionId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(session.startTime).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {Math.floor(session.duration / 60)} min
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {session.filesModified.join(', ')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {session.linesAdded}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {session.linesDeleted}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Export Options</h2>
        <p className="text-gray-600 mb-4">
          Click the export button to download the data above in PDF or CSV format.
          The PDF export will include the chart visualization.
        </p>

        <ExportService
          data={sampleData}
          filename="session-report"
          metadata={metadata}
          includeCharts={true}
          chartElements={chartRef.current ? [chartRef.current] : []}
          title="Session History Report"
          onExportStart={() => {
            console.log('Export started');
          }}
          onExportSuccess={(format) => {
            console.log(`Export successful: ${format}`);
          }}
          onExportError={(error, format) => {
            console.error(`Export failed (${format}):`, error);
          }}
        />
      </div>

      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-blue-900 mb-2">
          Export Features
        </h3>
        <ul className="list-disc list-inside text-blue-800 space-y-2">
          <li>PDF export includes charts rendered as images</li>
          <li>CSV export includes metadata as comments</li>
          <li>Both formats include export date, user ID, and date range</li>
          <li>Error handling with retry option</li>
          <li>Loading states during export</li>
          <li>Automatic browser download on success</li>
        </ul>
      </div>
    </div>
  );
};
