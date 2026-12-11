import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  SupportedLanguage,
  getLanguage,
  setLanguage,
  subscribeLanguage,
  t as sharedTranslate,
} from '@shared/i18n';
import Storage from '../../db/storage';

const STORAGE_LANG_KEY = '@app_language';

interface LanguageContextType {
  language: SupportedLanguage;
  setAppLanguage: (lang: SupportedLanguage) => Promise<void>;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setAppLanguage: async () => {},
  t: (key: string) => sharedTranslate(key, 'en'),
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLocalLang] = useState<SupportedLanguage>(getLanguage());

  // Restore saved preference on startup & listen for external setLanguage() calls
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const saved = await Storage.getItem(STORAGE_LANG_KEY);
        if (mounted && (saved === 'en' || saved === 'ta')) {
          setLanguage(saved);
          setLocalLang(saved);
        }
      } catch (err) {
        console.warn('Failed to restore app language:', err);
      }
    })();

    const unsubscribe = subscribeLanguage((nextLang) => {
      setLocalLang(nextLang);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const setAppLanguage = useCallback(async (nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    setLocalLang(nextLang);
    try {
      await Storage.setItem(STORAGE_LANG_KEY, nextLang);
    } catch (err) {
      console.warn('Failed to save app language:', err);
    }
  }, []);

  const t = useCallback(
    (key: string) => sharedTranslate(key, language),
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setAppLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextType {
  return useContext(LanguageContext);
}

