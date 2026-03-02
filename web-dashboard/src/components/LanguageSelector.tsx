import React from 'react';
import { useLocale } from '../hooks/useLocale';
import {
  SupportedLanguage,
  LANGUAGE_NAMES,
  getSupportedLanguages,
  changeLanguage,
} from '../utils/languageDetection';

interface LanguageSelectorProps {
  className?: string;
  onLanguageChange?: (language: SupportedLanguage) => void;
}

/**
 * Language selector component for switching between supported languages
 */
export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  className = '',
  onLanguageChange,
}) => {
  const { t, language } = useLocale();
  const supportedLanguages = getSupportedLanguages();

  const handleLanguageChange = async (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newLanguage = event.target.value as SupportedLanguage;
    await changeLanguage(newLanguage);
    
    if (onLanguageChange) {
      onLanguageChange(newLanguage);
    }
  };

  return (
    <div className={`language-selector ${className}`}>
      <label htmlFor="language-select" className="block text-sm font-medium text-gray-700 mb-2">
        {t('settings.language')}
      </label>
      <select
        id="language-select"
        value={language}
        onChange={handleLanguageChange}
        className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
      >
        {supportedLanguages.map((lang) => (
          <option key={lang} value={lang}>
            {LANGUAGE_NAMES[lang]}
          </option>
        ))}
      </select>
    </div>
  );
};
