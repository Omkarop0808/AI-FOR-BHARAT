import { useTranslation } from 'react-i18next';
import { getCurrentLanguage } from '../utils/languageDetection';
import {
  formatDate,
  formatTime,
  formatDateTime,
  formatNumber,
  formatDuration,
  formatPercentage,
  formatRelativeTime,
} from '../utils/localeFormatting';

/**
 * Custom hook for locale-aware formatting and translations
 */
export const useLocale = () => {
  const { t, i18n } = useTranslation();
  const language = getCurrentLanguage();

  return {
    t,
    language,
    changeLanguage: i18n.changeLanguage,
    
    // Formatting functions with current language
    formatDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) =>
      formatDate(date, language, options),
    
    formatTime: (date: Date | string, options?: Intl.DateTimeFormatOptions) =>
      formatTime(date, language, options),
    
    formatDateTime: (date: Date | string, options?: Intl.DateTimeFormatOptions) =>
      formatDateTime(date, language, options),
    
    formatNumber: (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(value, language, options),
    
    formatDuration: (seconds: number) =>
      formatDuration(seconds, language),
    
    formatPercentage: (value: number, decimals?: number) =>
      formatPercentage(value, language, decimals),
    
    formatRelativeTime: (date: Date | string) =>
      formatRelativeTime(date, language),
  };
};
