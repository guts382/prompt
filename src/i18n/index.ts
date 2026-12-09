import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { SupportedLanguage } from '../types/domain';
import en from './locales/en.json';
import hi from './locales/hi.json';
import ta from './locales/ta.json';

const STORAGE_KEY = 'resqchain_lang';

export function getInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'hi' || saved === 'ta') {
      return saved;
    }
  } catch {
    // Ignore storage restriction
  }
  return 'en';
}

export function syncHtmlLang(lang: SupportedLanguage): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

export function setAppLanguage(lang: SupportedLanguage): Promise<unknown> {
  syncHtmlLang(lang);
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage restriction
  }
  return i18n.changeLanguage(lang);
}

const initialLng = getInitialLanguage();
syncHtmlLang(initialLng);

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    ta: { translation: ta }
  },
  lng: initialLng,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

export default i18n;
