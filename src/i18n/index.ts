import ar from './ar.json';
import en from './en.json';

export const dictionaries = { ar, en } as const;
export type Locale = keyof typeof dictionaries;
export const LOCALES: Locale[] = ['ar', 'en'];

export function getLocale(input: string | undefined): Locale {
  return input === 'en' ? 'en' : 'ar';
}

export function dict(locale: Locale) {
  return dictionaries[locale];
}

export function dir(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'ar' ? 'en' : 'ar';
}

/** بادئة المسار (base في astro.config) — '/9.bvj' أو '' عند دومين مخصص */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export function href(locale: Locale, path: string): string {
  const clean = path === '/' ? '' : path.replace(/^\//, '');
  const ar = clean ? `/${clean}` : '/';
  const localized = locale === 'ar' ? ar : clean ? `/en/${clean}` : '/en/';
  return `${BASE}${localized}`;
}

/** تنسيق الأرقام حسب اللغة (عربية-هندية للعربية) */
export function n(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(value);
}
