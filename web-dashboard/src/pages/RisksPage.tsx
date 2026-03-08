import React from 'react';
import { RiskDashboard } from '../components/risks';

/**
 * Risks page — displays production risk analysis and security findings
 */
export const RisksPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Production Risks
        </h1>
      </div>
      <RiskDashboard />
    </div>
  );
};

export default RisksPage;
