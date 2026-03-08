import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Risk } from '../../types';
import { apiService } from '../../services/api.service';
import { useToast } from '../../hooks/useToast';

interface RiskDetailProps {
  risk: Risk;
  onClose: () => void;
  onStatusUpdate: (riskId: string, newStatus: Risk['status']) => void;
}

export const RiskDetail: React.FC<RiskDetailProps> = ({ risk, onClose, onStatusUpdate }) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [updating, setUpdating] = useState(false);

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

  const handleStatusUpdate = async (newStatus: Risk['status']) => {
    try {
      setUpdating(true);
      await apiService.updateRiskStatus(risk.riskId, newStatus);
      onStatusUpdate(risk.riskId, newStatus);
      showToast(t('risks.statusUpdated'), 'success');
    } catch (error: any) {
      console.error('Failed to update risk status:', error);
      showToast(error.message || t('risks.statusUpdateFailed'), 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-800/90 backdrop-blur-sm border border-slate-700/50 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-slate-800 border-b border-slate-700/50 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">{t('risks.riskDetails')}</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 transition-colors"
            aria-label={t('common.close')}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-6">
          {/* Status Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getSeverityColor(risk.severity)}`}>
              {t(`risks.${risk.severity}`)}
            </span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(risk.status)}`}>
              {t(`risks.${risk.status}`)}
            </span>
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-slate-700/50 text-slate-300">
              {t(`risks.${risk.category}`)}
            </span>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">{t('risks.description')}</h3>
            <p className="text-slate-300">{risk.description}</p>
          </div>

          {/* Detection Date */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">{t('risks.detectionDate')}</h3>
            <p className="text-slate-300">{formatDate(risk.detectionDate)}</p>
            {risk.resolvedDate && (
              <p className="text-slate-400 text-sm mt-1">
                {t('risks.resolvedOn')}: {formatDate(risk.resolvedDate)}
              </p>
            )}
          </div>

          {/* Affected Files */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">
              {t('risks.affectedFiles')} ({risk.affectedFiles.length})
            </h3>
            <div className="bg-slate-800/30 rounded-lg p-4 space-y-2">
              {risk.affectedFiles.map((file, index) => (
                <div key={index} className="flex items-center gap-2 text-sm text-slate-300">
                  <svg className="w-4 h-4 text-slate-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <code className="font-mono">{file}</code>
                </div>
              ))}
            </div>
          </div>

          {/* Analysis */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">{t('risks.analysis')}</h3>
            <div className="bg-blue-900/30 border border-blue-700/50 rounded-lg p-4">
              <p className="text-slate-300 whitespace-pre-wrap">{risk.analysis}</p>
            </div>
          </div>

          {/* Recommendations */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">{t('risks.recommendations')}</h3>
            <div className="bg-green-900/30 border border-green-700/50 rounded-lg p-4 space-y-3">
              {risk.recommendations.map((recommendation, index) => (
                <div key={index} className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-slate-300">{recommendation}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="border-t border-slate-700/50 pt-6">
            <h3 className="text-lg font-semibold text-white mb-4">{t('risks.updateStatus')}</h3>
            <div className="flex flex-wrap gap-3">
              {risk.status !== 'acknowledged' && (
                <button
                  onClick={() => handleStatusUpdate('acknowledged')}
                  disabled={updating}
                  className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {updating ? t('common.updating') : t('risks.markAcknowledged')}
                </button>
              )}
              {risk.status !== 'resolved' && (
                <button
                  onClick={() => handleStatusUpdate('resolved')}
                  disabled={updating}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {updating ? t('common.updating') : t('risks.markResolved')}
                </button>
              )}
              {risk.status !== 'open' && (
                <button
                  onClick={() => handleStatusUpdate('open')}
                  disabled={updating}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {updating ? t('common.updating') : t('risks.markOpen')}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-slate-800/50 border-t border-slate-700/50 px-6 py-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-500 transition-colors font-medium"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
};
