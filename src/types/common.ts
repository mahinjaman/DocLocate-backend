/**
 * A localized string carries both supported languages.
 * Used across clinics and categories for full bilingual content.
 */
export interface LocalizedString {
  en: string;
  ar: string;
}

export type SupportedLocale = 'en' | 'ar';

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['en', 'ar'];
