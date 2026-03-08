import React from 'react';
import { AchievementsDashboard } from '../components/achievements';

/**
 * Achievements page — displays badges, milestones, and gamification elements
 */
export const AchievementsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Achievements & Badges
        </h1>
      </div>
      <AchievementsDashboard />
    </div>
  );
};

export default AchievementsPage;
