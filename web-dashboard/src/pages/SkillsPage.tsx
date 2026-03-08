import React from 'react';
import { SkillDashboard } from '../components/skills';

/**
 * Skills page — displays skill progress, milestones, and learning paths
 */
export const SkillsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Skill Progress
        </h1>
      </div>
      <SkillDashboard />
    </div>
  );
};

export default SkillsPage;
