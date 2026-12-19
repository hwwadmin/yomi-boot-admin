import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import enUS from './locales/en-US'
import zhCN from './locales/zh-CN'
import { isLocaleCode, type LocaleCode } from './types'

export const LOCALE_STORAGE_KEY = 'yomi:locale'

/** 有本地选择用本地选择，其次跟随浏览器，最终回退中文 */
function detectLocale(): LocaleCode {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (isLocaleCode(stored)) return stored
  } catch {
    // localStorage 不可用时直接看浏览器语言
  }
  return navigator.language.toLowerCase().startsWith('en') ? 'en-US' : 'zh-CN'
}

const initialLocale = detectLocale()

void i18n.use(initReactI18next).init({
  resources: {
    'zh-CN': { translation: zhCN },
    'en-US': { translation: enUS },
  },
  lng: initialLocale,
  fallbackLng: 'zh-CN',
  interpolation: { escapeValue: false },
  returnNull: false,
})

export function getLocale(): LocaleCode {
  return isLocaleCode(i18n.language) ? i18n.language : 'zh-CN'
}

function applyDocumentLang(locale: string) {
  document.documentElement.lang = locale
}

export function setLocale(locale: LocaleCode) {
  void i18n.changeLanguage(locale)
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // 无法持久化时仅本次生效
  }
}

i18n.on('languageChanged', applyDocumentLang)
applyDocumentLang(initialLocale)

export default i18n
