// Push texts. Country names come from the built-in Intl list, in the person's own language.
export type AlertKind = 'onBooking' | 'fiveDaysBefore' | 'onLanding';

const TEXT: Record<AlertKind, Record<'az' | 'en' | 'ru', [string, string]>> = {
  onBooking: {
    az: ['Biletiniz tapıldı: {c}', 'Səfər tarixlərini əlavə etdik. Yola çıxmazdan əvvəl bilməli olduğunuz fərqlərə baxın.'],
    en: ['Your ticket was found: {c}', 'We added your trip dates. See the key differences to know before you go.'],
    ru: ['Билет найден: {c}', 'Мы добавили даты поездки. Посмотрите главные отличия перед дорогой.'],
  },
  fiveDaysBefore: {
    az: ['{c}: 5 gün qaldı', 'Səfərdən əvvəl checklist-ə baxın.'],
    en: ['{c}: 5 days to go', 'Check your pre-trip checklist.'],
    ru: ['{c}: осталось 5 дней', 'Проверьте чек-лист перед поездкой.'],
  },
  onLanding: {
    az: ['Xoş gəldiniz: {c}', 'Nəqliyyat, SIM kart və təcili nömrələr üçün bələdçini açın.'],
    en: ['Welcome: {c}', 'Open the guide for transport, SIM cards and emergency numbers.'],
    ru: ['Добро пожаловать: {c}', 'Откройте гида: транспорт, SIM-карты и экстренные номера.'],
  },
};

export function alertText(kind: AlertKind, destIso2: string, lang: string): { title: string; body: string } {
  const l = lang === 'en' || lang === 'ru' ? lang : 'az';
  const country = new Intl.DisplayNames([l], { type: 'region' }).of(destIso2) ?? destIso2;
  const [title, body] = TEXT[kind][l];
  return { title: title.replace('{c}', country), body };
}
