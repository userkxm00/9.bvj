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

export function href(locale: Locale, path: string): string {
  const clean = path === '/' ? '' : path.replace(/^\//, '');
  return locale === 'ar' ? `/${clean}` : `/en/${clean}`;
}

/** تنسيق الأرقام حسب اللغة (عربية-هندية للعربية) */
export function n(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(value);
}
