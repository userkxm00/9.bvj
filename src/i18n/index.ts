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

/** تنسيق الأرقام — أرقام لاتينية عادية (0-9) كما يفضّل الجمهور الجزائري */
export function n(value: number, _locale: Locale): string {
  return new Intl.NumberFormat('en-US').format(value);
}
