import en from './en.json';
import ta from './ta.json';

export type SupportedLanguage = 'en' | 'ta';

const translations: Record<SupportedLanguage, typeof en> = {
  en,
  ta,
};

let currentLanguage: SupportedLanguage = 'en';
const listeners = new Set<(lang: SupportedLanguage) => void>();

export function setLanguage(lang: SupportedLanguage): void {
  if (currentLanguage === lang) return;
  currentLanguage = lang;
  listeners.forEach((cb) => {
    try {
      cb(lang);
    } catch {}
  });
}

export function getLanguage(): SupportedLanguage {
  return currentLanguage;
}

export function subscribeLanguage(listener: (lang: SupportedLanguage) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function lookupKey(dict: any, parts: string[]): string | undefined {
  let current: any = dict;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = current[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

/**
 * Type-safe path translation helper with automatic English fallback.
 * e.g., t('app.name') -> 'SHRI AMUDHA FINANCE' or 'ஸ்ரீ அமுத ஃபைனான்ஸ்'
 */
export function t(key: string, lang: SupportedLanguage = currentLanguage): string {
  const parts = key.split('.');
  const primary = lookupKey(translations[lang] || translations.en, parts);
  if (primary !== undefined) return primary;

  if (lang !== 'en') {
    const fallback = lookupKey(translations.en, parts);
    if (fallback !== undefined) return fallback;
  }

  return key;
}

export { en, ta };
