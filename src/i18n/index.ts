import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import ur from './ur.json';

const STORAGE_KEY = 'elite_motors_lang';

export function getSavedLanguage(): 'en' | 'ur' {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'ur' ? 'ur' : 'en';
  } catch {
    return 'en';
  }
}

export function applyDocumentLanguage(lang: 'en' | 'ur', isAdminRoute = false): void {
  const effectiveLang = isAdminRoute ? 'en' : lang;
  document.documentElement.lang = effectiveLang;
  document.documentElement.dir = effectiveLang === 'ur' ? 'rtl' : 'ltr';
}

const initialLang = getSavedLanguage();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ur: { translation: ur },
  },
  lng: initialLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export function setAppLanguage(lang: 'en' | 'ur', isAdminRoute = false): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore storage failures
  }
  i18n.changeLanguage(lang);
  applyDocumentLanguage(lang, isAdminRoute);
}

export default i18n;
