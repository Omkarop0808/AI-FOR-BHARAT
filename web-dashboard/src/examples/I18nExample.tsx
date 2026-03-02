import React from 'react';
import { useLocale } from '../hooks/useLocale';
import { LanguageSelector } from '../components/LanguageSelector';

/**
 * Example component demonstrating i18n usage
 */
export const I18nExample: React.FC = () => {
  const { t, formatDate, formatNumber, formatDuration, formatPercentage } = useLocale();

  const exampleDate = new Date('2024-01-15T14:30:00');
  const exampleNumber = 1234567.89;
  const exampleDuration = 7325; // 2 hours, 2 minutes, 5 seconds
  const examplePercentage = 87.5;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">{t('common.info')}: i18n Example</h1>

      {/* Language Selector */}
      <div className="mb-8">
        <LanguageSelector />
      </div>

      {/* Translation Examples */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">Translation Examples</h2>
        <div className="space-y-2">
          <p><strong>Common:</strong> {t('common.loading')}</p>
          <p><strong>Auth:</strong> {t('auth.login')}</p>
          <p><strong>Sessions:</strong> {t('sessions.title')}</p>
          <p><strong>Skills:</strong> {t('skills.codeQuality')}</p>
          <p><strong>Risks:</strong> {t('risks.severity')}</p>
          <p><strong>Navigation:</strong> {t('navigation.home')}</p>
        </div>
      </div>

      {/* Formatting Examples */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">Formatting Examples</h2>
        <div className="space-y-2">
          <p><strong>Date:</strong> {formatDate(exampleDate)}</p>
          <p><strong>Number:</strong> {formatNumber(exampleNumber)}</p>
          <p><strong>Duration:</strong> {formatDuration(exampleDuration)}</p>
          <p><strong>Percentage:</strong> {formatPercentage(examplePercentage, 1)}</p>
        </div>
      </div>

      {/* Interpolation Example */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">Interpolation Example</h2>
        <p>{t('sessions.resultsCount', { count: 42 })}</p>
      </div>

      {/* All Supported Languages */}
      <div className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">Supported Languages</h2>
        <ul className="list-disc list-inside space-y-1">
          <li>English (en)</li>
          <li>हिन्दी (hi)</li>
          <li>தமிழ் (ta)</li>
          <li>తెలుగు (te)</li>
        </ul>
      </div>
    </div>
  );
};

export default I18nExample;
