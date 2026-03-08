import React from 'react';
import { ProductivityDashboard } from '../components/productivity';

/**
 * Productivity page — displays productivity metrics, heatmap, and trends
 */
export const ProductivityPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">
          Productivity Analytics
        </h1>
      </div>
      <ProductivityDashboard />
    </div>
  );
};

export default ProductivityPage;
