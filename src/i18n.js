// Two languages. The English text is the key, so anything untranslated still reads as English.
import { FA } from './fa.js';

let language = 'en';
export const setLanguage = (next) => { language = next === 'fa' ? 'fa' : 'en'; };
export const getLanguage = () => language;
export const isRTL = () => language === 'fa';

// {name} in the text is replaced by values.name.
export function tr(text, values = {}) {
  const template = (language === 'fa' && FA[text]) || text;
  // In Persian each value is isolated, so an English name or a number cannot reorder the sentence around it.
  return template.replace(/\{(\w+)\}/g, (_, key) => (language === 'fa' ? `\u2068${values[key] ?? ''}\u2069` : values[key] ?? ''));
}

export const translated = (options) => options.map((o) => ({ ...o, label: tr(o.label) }));

// Persian digits for numbers the app writes itself. Never used on booking codes or addresses.
export const digits = (value) => (language === 'fa' ? String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(value));

// A Persian or Arabic keyboard types other digits, so read those as 0-9.
export const toLatinDigits = (text) => String(text)
  .replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 0x06f0)
  .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660)
  .replace(/٫/g, '.')
  .replace(/٬/g, '');
