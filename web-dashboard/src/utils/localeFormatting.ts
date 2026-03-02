import { SupportedLanguage } from './languageDetection';

/**
 * Locale mapping for Intl API
 */
const LOCALE_MAP: Record<SupportedLanguage, string> = {
  en: 'en-US',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
};

/**
 * Get the locale string for Intl API based on language
 */
export const getLocale = (language: SupportedLanguage): string => {
  return LOCALE_MAP[language] || LOCALE_MAP.en;
};

/**
 * Format a date according to the current locale
 * @param date - Date to format
 * @param language - Language code
 * @param options - Intl.DateTimeFormatOptions
 */
export const formatDate = (
  date: Date | string,
  language: SupportedLanguage,
  options?: Intl.DateTimeFormatOptions
): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const locale = getLocale(language);
  
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  };
  
  return new Intl.DateTimeFormat(locale, defaultOptions).format(dateObj);
};

/**
 * Format a time according to the current locale
 * @param date - Date/time to format
 * @param language - Language code
 * @param options - Intl.DateTimeFormatOptions
 */
export const formatTime = (
  date: Date | string,
  language: SupportedLanguage,
  options?: Intl.DateTimeFormatOptions
): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const locale = getLocale(language);
  
  const defaultOptions: Intl.DateTimeFormatOptions = {
    hour: '2-digit',
    minute: '2-digit',
    ...options,
  };
  
  return new Intl.DateTimeFormat(locale, defaultOptions).format(dateObj);
};

/**
 * Format a date and time according to the current locale
 * @param date - Date/time to format
 * @param language - Language code
 * @param options - Intl.DateTimeFormatOptions
 */
export const formatDateTime = (
  date: Date | string,
  language: SupportedLanguage,
  options?: Intl.DateTimeFormatOptions
): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const locale = getLocale(language);
  
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...options,
  };
  
  return new Intl.DateTimeFormat(locale, defaultOptions).format(dateObj);
};

/**
 * Format a number according to the current locale
 * @param value - Number to format
 * @param language - Language code
 * @param options - Intl.NumberFormatOptions
 */
export const formatNumber = (
  value: number,
  language: SupportedLanguage,
  options?: Intl.NumberFormatOptions
): string => {
  const locale = getLocale(language);
  return new Intl.NumberFormat(locale, options).format(value);
};

/**
 * Format a duration in seconds to a human-readable string
 * @param seconds - Duration in seconds
 * @param _language - Language code (reserved for future use)
 */
export const formatDuration = (seconds: number, _language: SupportedLanguage): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  
  const parts: string[] = [];
  
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  if (minutes > 0) {
    parts.push(`${minutes}m`);
  }
  if (secs > 0 || parts.length === 0) {
    parts.push(`${secs}s`);
  }
  
  return parts.join(' ');
};

/**
 * Format a percentage according to the current locale
 * @param value - Value to format (0-100)
 * @param language - Language code
 * @param decimals - Number of decimal places
 */
export const formatPercentage = (
  value: number,
  language: SupportedLanguage,
  decimals: number = 0
): string => {
  const locale = getLocale(language);
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value / 100);
};

/**
 * Format a relative time (e.g., "2 hours ago")
 * @param date - Date to format
 * @param language - Language code
 */
export const formatRelativeTime = (
  date: Date | string,
  language: SupportedLanguage
): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const locale = getLocale(language);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);
  
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  
  if (diffInSeconds < 60) {
    return rtf.format(-diffInSeconds, 'second');
  } else if (diffInSeconds < 3600) {
    return rtf.format(-Math.floor(diffInSeconds / 60), 'minute');
  } else if (diffInSeconds < 86400) {
    return rtf.format(-Math.floor(diffInSeconds / 3600), 'hour');
  } else if (diffInSeconds < 604800) {
    return rtf.format(-Math.floor(diffInSeconds / 86400), 'day');
  } else if (diffInSeconds < 2592000) {
    return rtf.format(-Math.floor(diffInSeconds / 604800), 'week');
  } else if (diffInSeconds < 31536000) {
    return rtf.format(-Math.floor(diffInSeconds / 2592000), 'month');
  } else {
    return rtf.format(-Math.floor(diffInSeconds / 31536000), 'year');
  }
};
