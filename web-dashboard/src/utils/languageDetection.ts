import i18n from '../config/i18n.config';

/**
 * Supported languages in the application
 */
export type SupportedLanguage = 'en' | 'hi' | 'ta' | 'te';

/**
 * Language names for display
 */
export const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  ta: 'தமிழ் (Tamil)',
  te: 'తెలుగు (Telugu)',
};

/**
 * Get the current language from i18n
 */
export const getCurrentLanguage = (): SupportedLanguage => {
  return i18n.language as SupportedLanguage;
};

/**
 * Change the application language
 * @param language - The language code to switch to
 */
export const changeLanguage = async (language: SupportedLanguage): Promise<void> => {
  await i18n.changeLanguage(language);
  // Store in localStorage for persistence
  localStorage.setItem('preferredLanguage', language);
};

/**
 * Initialize language from user settings or localStorage
 * @param userLanguage - Optional language from user settings
 */
export const initializeLanguage = async (userLanguage?: SupportedLanguage): Promise<void> => {
  // Priority: 1. User settings, 2. localStorage, 3. Browser language, 4. Default (en)
  const storedLanguage = localStorage.getItem('preferredLanguage') as SupportedLanguage;
  const language = userLanguage || storedLanguage || 'en';
  
  await i18n.changeLanguage(language);
};

/**
 * Get all supported languages
 */
export const getSupportedLanguages = (): SupportedLanguage[] => {
  return ['en', 'hi', 'ta', 'te'];
};
