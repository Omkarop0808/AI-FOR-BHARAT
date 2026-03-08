import React from 'react';
import { SessionList } from '../components/sessions';

/**
 * Sessions page — displays all coding sessions with filters and details
 */
export const SessionsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Coding Sessions
        </h1>
      </div>
      <SessionList />
    </div>
  );
};

export default SessionsPage;
