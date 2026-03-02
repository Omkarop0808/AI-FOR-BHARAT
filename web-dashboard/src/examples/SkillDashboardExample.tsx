import React from 'react';
import { SkillDashboard } from '../components/skills';

/**
 * SkillDashboard Example
 * 
 * This example demonstrates the SkillDashboard component which:
 * - Fetches skill metrics from the API service
 * - Displays overview cards for each skill dimension (code quality, testing, architecture, security, performance)
 * - Shows current level (0-100) with a progress bar
 * - Displays trend indicator (improving/stable/declining) with appropriate icon and color
 * 
 * Requirements: 4.1, 4.3
 * 
 * The component automatically:
 * - Fetches data on mount using the authenticated user's ID
 * - Handles loading states with a spinner
 * - Handles errors with user-friendly messages
 * - Displays "no data" message when skill data is unavailable
 * - Calculates trends from historical data if not provided by the API
 * - Uses responsive grid layout (1 column on mobile, 2 on tablet, 3 on desktop)
 * 
 * Trend Calculation:
 * - Compares the latest metric with the previous one
 * - If difference > 2 points: "improving" (green)
 * - If difference < -2 points: "declining" (red)
 * - Otherwise: "stable" (gray)
 * 
 * Usage:
 * ```tsx
 * import { SkillDashboard } from './components/skills';
 * 
 * function SkillsPage() {
 *   return (
 *     <div className="container mx-auto p-6">
 *       <SkillDashboard />
 *     </div>
 *   );
 * }
 * ```
 */
export const SkillDashboardExample: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Skill Dashboard Example
          </h1>
          <p className="text-gray-600">
            This component displays an overview of skill metrics across multiple dimensions.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <SkillDashboard />
        </div>

        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-blue-900 mb-3">
            Component Features
          </h2>
          <ul className="space-y-2 text-blue-800">
            <li className="flex items-start">
              <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Fetches skill metrics from API service automatically</span>
            </li>
            <li className="flex items-start">
              <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Displays 5 skill dimensions: Code Quality, Testing, Architecture, Security, Performance</span>
            </li>
            <li className="flex items-start">
              <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Shows current level (0-100) with visual progress bar</span>
            </li>
            <li className="flex items-start">
              <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Displays trend indicators (improving/stable/declining) with icons and colors</span>
            </li>
            <li className="flex items-start">
              <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Responsive grid layout (mobile, tablet, desktop)</span>
            </li>
            <li className="flex items-start">
              <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Handles loading, error, and empty states gracefully</span>
            </li>
            <li className="flex items-start">
              <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Calculates trends automatically if not provided by API</span>
            </li>
            <li className="flex items-start">
              <svg className="w-5 h-5 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span>Fully internationalized with i18n support</span>
            </li>
          </ul>
        </div>

        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h2 className="text-lg font-semibold text-yellow-900 mb-3">
            API Integration
          </h2>
          <p className="text-yellow-800 mb-3">
            The component uses the <code className="bg-yellow-100 px-2 py-1 rounded">apiService.getSkillMetrics(userId)</code> method
            to fetch skill data from the backend.
          </p>
          <p className="text-yellow-800">
            Expected API response format:
          </p>
          <pre className="bg-yellow-100 p-4 rounded mt-2 overflow-x-auto text-sm">
{`{
  "codeQuality": [
    {
      "userId": "user-123",
      "skillArea": "code_quality",
      "level": 75,
      "timestamp": "2024-01-15T10:00:00Z",
      "evidence": ["Clean code practices"],
      "trend": "improving"
    }
  ],
  "testing": [...],
  "architecture": [...],
  "security": [...],
  "performance": [...]
}`}
          </pre>
        </div>
      </div>
    </div>
  );
};
