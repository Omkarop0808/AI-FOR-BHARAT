import React from 'react';
import { InsightsDashboard } from '../components/insights';

/**
 * Insights page — displays AI-powered insights and recommendations
 */
export const InsightsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          AI Insights
        </h1>
      </div>
      <InsightsDashboard />
    </div>
  );
};

export default InsightsPage;
