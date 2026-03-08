import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Risk, RiskFilters } from '../../types';
import { MultiSelect } from '../filters/MultiSelect';

interface RiskListProps {
  risks: Risk[];
  onRiskClick: (risk: Risk) => void;
}

export const RiskList: React.FC<RiskListProps> = ({ risks, onRiskClick }) => {
  const { t } = useTranslation();
  const [filters, setFilters] = useState<RiskFilters>({
    severity: [],
    status: [],
    category: [],
  });

  const severityOptions = [
    { value: 'critical', label: t('risks.critical') },
    { value: 'high', label: t('risks.high') },
    { value: 'medium', label: t('risks.medium') },
    { value: 'low', label: t('risks.low') },
  ];

  const statusOptions = [
    { value: 'open', label: t('risks.open') },
    { value: 'acknowledged', label: t('risks.acknowledged') },
    { value: 'resolved', label: t('risks.resolved') },
  ];

  const categoryOptions = [
    { value: 'security', label: t('risks.security') },
    { value: 'performance', label: t('risks.performance') },
    { value: 'reliability', label: t('risks.reliability') },
    { value: 'maintainability', label: t('risks.maintainability') },
  ];

  const filteredRisks = risks.filter((risk) => {
    if (filters.severity && filters.severity.length > 0 && !filters.severity.includes(risk.severity)) {
      return false;
    }
    if (filters.status && filters.status.length > 0 && !filters.status.includes(risk.status)) {
      return false;
    }
    if (filters.category && filters.category.length > 0 && !filters.category.includes(risk.category)) {
      return false;
    }
    return true;
  });

  const getSeverityColor = (severity: Risk['severity']) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-900/30 text-red-400 border-red-700/50';
      case 'high':
        return 'bg-orange-900/30 text-orange-400 border-orange-700/50';
      case 'medium':
        return 'bg-yellow-900/30 text-yellow-400 border-yellow-700/50';
      case 'low':
        return 'bg-blue-900/30 text-blue-400 border-blue-700/50';
    }
  };

  const getStatusColor = (status: Risk['status']) => {
    switch (status) {
      case 'open':
        return 'bg-red-900/30 text-red-400';
      case 'acknowledged':
        return 'bg-yellow-900/30 text-yellow-400';
      case 'resolved':
        return 'bg-green-900/30 text-green-400';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg p-4">
        <h3 className="text-lg font-semibold text-white mb-4">{t('risks.filters')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <MultiSelect
            label={t('risks.severity')}
            options={severityOptions}
            value={filters.severity || []}
            onChange={(values) => setFilters({ ...filters, severity: values as Risk['severity'][] })}
            placeholder={t('risks.selectSeverity')}
          />
          <MultiSelect
            label={t('risks.status')}
            options={statusOptions}
            value={filters.status || []}
            onChange={(values) => setFilters({ ...filters, status: values as Risk['status'][] })}
            placeholder={t('risks.selectStatus')}
          />
          <MultiSelect
            label={t('risks.category')}
            options={categoryOptions}
            value={filters.category || []}
            onChange={(values) => setFilters({ ...filters, category: values as Risk['category'][] })}
            placeholder={t('risks.selectCategory')}
          />
        </div>
        {(filters.severity?.length || filters.status?.length || filters.category?.length) ? (
          <button
            onClick={() => setFilters({ severity: [], status: [], category: [] })}
            className="mt-4 text-sm text-teal-400 hover:text-teal-300 font-medium"
          >
            {t('common.clearFilters')}
          </button>
        ) : null}
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">
          {t('risks.showingResults', { count: filteredRisks.length, total: risks.length })}
        </p>
      </div>

      {/* Risk List */}
      <div className="space-y-3">
        {filteredRisks.length === 0 ? (
          <div className="bg-slate-800/30 border border-slate-700/50 rounded-lg p-8 text-center">
            <svg className="w-12 h-12 text-slate-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p className="text-slate-400">{t('risks.noRisksFound')}</p>
          </div>
        ) : (
          filteredRisks.map((risk) => (
            <div
              key={risk.riskId}
              onClick={() => onRiskClick(risk)}
              className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-lg hover:bg-slate-700/50 transition-colors cursor-pointer p-4 border-l-4"
              style={{
                borderLeftColor:
                  risk.severity === 'critical'
                    ? '#dc2626'
                    : risk.severity === 'high'
                    ? '#ea580c'
                    : risk.severity === 'medium'
                    ? '#eab308'
                    : '#3b82f6',
              }}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(risk.severity)}`}>
                      {t(`risks.${risk.severity}`)}
                    </span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(risk.status)}`}>
                      {t(`risks.${risk.status}`)}
                    </span>
                    <span className="px-2 py-1 rounded text-xs font-medium bg-slate-700/50 text-slate-300">
                      {t(`risks.${risk.category}`)}
                    </span>
                  </div>
                  <h4 className="text-base font-semibold text-white mb-1">{risk.description}</h4>
                  <p className="text-sm text-slate-400 mb-2">
                    {t('risks.detectedOn')}: {formatDate(risk.detectionDate)}
                  </p>
                </div>
                <svg className="w-5 h-5 text-slate-500 flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>
                  {risk.affectedFiles.length} {t('risks.affectedFiles')}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
