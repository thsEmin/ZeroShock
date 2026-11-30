import type { Language } from '../i18n/strings';

export type Country = {
  code: string;
  currency: string;
  continent: 'europe' | 'asia' | 'africa' | 'north_america' | 'south_america' | 'oceania';
  name: Record<Language, string>;
};

const c = (code: string, currency: string, continent: Country['continent'], az: string, en: string, ru: string): Country => ({
  code, currency, continent, name: { az, en, ru },
});

// The 30 supported countries (5 per continent, Azerbaijan included).
export const countries: Country[] = [
  c('FR', 'EUR', 'europe', 'Fransa', 'France', 'Франция'),
  c('ES', 'EUR', 'europe', 'İspaniya', 'Spain', 'Испания'),
  c('IT', 'EUR', 'europe', 'İtaliya', 'Italy', 'Италия'),
  c('TR', 'TRY', 'europe', 'Türkiyə', 'Türkiye', 'Турция'),
  c('GB', 'GBP', 'europe', 'Böyük Britaniya', 'United Kingdom', 'Великобритания'),
  c('AZ', 'AZN', 'asia', 'Azərbaycan', 'Azerbaijan', 'Азербайджан'),
  c('JP', 'JPY', 'asia', 'Yaponiya', 'Japan', 'Япония'),
  c('CN', 'CNY', 'asia', 'Çin', 'China', 'Китай'),
  c('TH', 'THB', 'asia', 'Tailand', 'Thailand', 'Таиланд'),
  c('AE', 'AED', 'asia', 'BƏƏ', 'UAE', 'ОАЭ'),
  c('EG', 'EGP', 'africa', 'Misir', 'Egypt', 'Египет'),
  c('MA', 'MAD', 'africa', 'Mərakeş', 'Morocco', 'Марокко'),
  c('ZA', 'ZAR', 'africa', 'Cənubi Afrika', 'South Africa', 'ЮАР'),
  c('TN', 'TND', 'africa', 'Tunis', 'Tunisia', 'Тунис'),
  c('KE', 'KES', 'africa', 'Keniya', 'Kenya', 'Кения'),
  c('US', 'USD', 'north_america', 'ABŞ', 'United States', 'США'),
  c('CA', 'CAD', 'north_america', 'Kanada', 'Canada', 'Канада'),
  c('MX', 'MXN', 'north_america', 'Meksika', 'Mexico', 'Мексика'),
  c('CU', 'CUP', 'north_america', 'Kuba', 'Cuba', 'Куба'),
  c('DO', 'DOP', 'north_america', 'Dominikan Respublikası', 'Dominican Republic', 'Доминиканская Республика'),
  c('BR', 'BRL', 'south_america', 'Braziliya', 'Brazil', 'Бразилия'),
  c('AR', 'ARS', 'south_america', 'Argentina', 'Argentina', 'Аргентина'),
  c('PE', 'PEN', 'south_america', 'Peru', 'Peru', 'Перу'),
  c('CO', 'COP', 'south_america', 'Kolumbiya', 'Colombia', 'Колумбия'),
  c('CL', 'CLP', 'south_america', 'Çili', 'Chile', 'Чили'),
  c('AU', 'AUD', 'oceania', 'Avstraliya', 'Australia', 'Австралия'),
  c('NZ', 'NZD', 'oceania', 'Yeni Zelandiya', 'New Zealand', 'Новая Зеландия'),
  c('FJ', 'FJD', 'oceania', 'Fici', 'Fiji', 'Фиджи'),
  c('PG', 'PGK', 'oceania', 'Papua-Yeni Qvineya', 'Papua New Guinea', 'Папуа — Новая Гвинея'),
  c('WS', 'WST', 'oceania', 'Samoa', 'Samoa', 'Самоа'),
];

export const findCountry = (code: string) => countries.find((x) => x.code === code) ?? countries[5];

/** Unicode regional-indicator flag emoji (works offline on iOS/Android/macOS). */
export const countryFlag = (code: string) =>
  code.toUpperCase().replace(/[A-Z]/g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));

/** Crisp rectangular PNG flag for all web & mobile screens. */
export const countryFlagUrl = (code: string) =>
  `https://flagcdn.com/w80/${code.toLowerCase()}.png`;
