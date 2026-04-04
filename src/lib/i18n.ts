import en from '@/locales/en.json';
import tr from '@/locales/tr.json';
import ru from '@/locales/ru.json';
import es from '@/locales/es.json';
import fr from '@/locales/fr.json';

export const translations: Record<string, Record<string, string>> = { en, tr, ru, es, fr };

export function translate(key: string, lang = 'en'): string {
  const dict = translations[lang] ?? translations['en'];
  return (dict[key] ?? translations['en'][key] ?? key) as string;
}
