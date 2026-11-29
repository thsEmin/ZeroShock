// Real annual events for the 15 main destinations (Explore → Events), Dec 2026 – Nov 2027.
// Dates marked `approx` move every year (lunar calendar, organiser schedules) and are
// estimates: check them before release. Prices are SAMPLE values in USD, converted in ./cities.
import type { Language } from '../i18n/strings';

type L = Record<Language, string>;

export type EventCategory = 'festival' | 'concert' | 'exhibition' | 'holiday' | 'city' | 'sport' | 'market' | 'film' | 'food' | 'religious';

export const categoryLabels: Record<EventCategory, L> = {
  festival: { az: 'Festival', en: 'Festival', ru: 'Фестиваль' },
  concert: { az: 'Konsert', en: 'Concert', ru: 'Концерт' },
  exhibition: { az: 'Sərgi', en: 'Exhibition', ru: 'Выставка' },
  holiday: { az: 'Bayram', en: 'Holiday', ru: 'Праздник' },
  city: { az: 'Şəhər', en: 'City', ru: 'Город' },
  sport: { az: 'İdman', en: 'Sport', ru: 'Спорт' },
  market: { az: 'Yarmarka', en: 'Market', ru: 'Ярмарка' },
  film: { az: 'Kino', en: 'Film', ru: 'Кино' },
  food: { az: 'Yemək', en: 'Food', ru: 'Еда' },
  religious: { az: 'Dini', en: 'Religious', ru: 'Религия' },
};

export type RealEvent = { id: string; start: string; end: string; title: L; category: EventCategory; usd: number; approx?: boolean };

const e = (id: string, start: string, end: string, az: string, en: string, ru: string, category: EventCategory, usd = 0, approx = false): RealEvent => ({
  id, start, end, title: { az, en, ru }, category, usd, approx,
});
const ALL_YEAR: [string, string] = ['2026-11-01', '2027-11-30'];
// Date not known yet: sorts last and never matches a trip.
const TBA: [string, string] = ['9999-12-31', '9999-12-31'];
const NO_PRICE = -1; // price not known

const months: Record<Language, string[]> = {
  az: ['YAN', 'FEV', 'MAR', 'APR', 'MAY', 'İYN', 'İYL', 'AVQ', 'SEN', 'OKT', 'NOY', 'DEK'],
  en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
  ru: ['ЯНВ', 'ФЕВ', 'МАР', 'АПР', 'МАЯ', 'ИЮН', 'ИЮЛ', 'АВГ', 'СЕН', 'ОКТ', 'НОЯ', 'ДЕК'],
};
const dateTba: L = { az: 'Tarix dəqiqləşir', en: 'Date to be confirmed', ru: 'Дата уточняется' };
const allYear: L = { az: 'Bütün il', en: 'All year', ru: 'Круглый год' };

/** "16 DEK", "17–19 DEK", "18 DEK – 10 YAN"; "~" when the date is an estimate. */
export function dateLabel(ev: Pick<RealEvent, 'start' | 'end' | 'approx'>): L {
  if (ev.start === TBA[0]) return dateTba;
  if (ev.start === ALL_YEAR[0] && ev.end === ALL_YEAR[1]) return allYear;
  const [, sm, sd] = ev.start.split('-').map(Number);
  const [, em, ed] = ev.end.split('-').map(Number);
  const out = {} as L;
  for (const lang of ['az', 'en', 'ru'] as Language[]) {
    const m = months[lang];
    const text = ev.start === ev.end ? `${sd} ${m[sm - 1]}` : sm === em ? `${sd}–${ed} ${m[sm - 1]}` : `${sd} ${m[sm - 1]} – ${ed} ${m[em - 1]}`;
    out[lang] = ev.approx ? `~${text}` : text;
  }
  return out;
}

export const realEvents: Record<string, RealEvent[]> = {
  AZ: [
    e('AZ-x1', '2026-12-15', '2027-01-10', 'Bulvarda Yeni il şəhərciyi və işıqlar', 'New Year village & lights on the Boulevard', 'Новогодний городок и огни на Бульваре', 'city', 0, true),
    e('AZ-x2', '2026-12-31', '2027-01-01', 'Həmrəylik Günü və Yeni il gecəsi', 'Solidarity Day & New Year’s Eve', 'День солидарности и Новогодняя ночь', 'holiday'),
    e('AZ-x3', '2027-03-10', '2027-03-11', 'Ramazan bayramı', 'Ramadan Bayram (Eid al-Fitr)', 'Рамазан-байрам', 'religious', 0, true),
    e('AZ-x4', '2027-03-16', '2027-03-16', 'Axır çərşənbə: tonqallar və şirniyyat', 'Last Tuesday before Novruz: bonfires & sweets', 'Последний вторник перед Новрузом: костры и сладости', 'holiday'),
    e('AZ-x5', '2027-03-20', '2027-03-24', 'Novruz bayramı: İçərişəhərdə şənliklər', 'Novruz: celebrations in the Old City', 'Новруз: гуляния в Ичеришехер', 'holiday'),
    e('AZ-x6', '2027-05-10', '2027-05-10', 'Gül bayramı', 'Flower Festival', 'Праздник цветов', 'festival'),
    e('AZ-x7', '2027-05-28', '2027-05-28', 'Müstəqillik Günü', 'Independence Day', 'День независимости', 'holiday'),
    e('AZ-x8', '2027-09-17', '2027-09-19', 'Formula 1: Azərbaycan Qran-prisi', 'Formula 1: Azerbaijan Grand Prix', 'Формула-1: Гран-при Азербайджана', 'sport', 150, true),
    e('AZ-x9', '2027-10-01', '2027-10-10', 'Bakı Caz Festivalı', 'Baku Jazz Festival', 'Бакинский джазовый фестиваль', 'concert', 25, true),
    e('AZ-p1', ...TBA, 'Beynəlxalq Muğam Festivalı', 'International Mugham Festival', 'Международный фестиваль мугама', 'concert', NO_PRICE),
    e('AZ-p2', ...TBA, 'Xalça festivalı', 'Carpet Festival', 'Фестиваль ковра', 'festival', NO_PRICE),
    e('AZ-p3', ...TBA, 'Azərbaycan xalq rəqsləri', 'Azerbaijani folk dances', 'Азербайджанские народные танцы', 'concert', NO_PRICE),
  ],
  TR: [
    e('TR-x1', ...ALL_YEAR, 'Qalata Mövləvixanəsində səma mərasimi (bazar günləri)', 'Whirling dervish sema at Galata Mevlevihanesi (Sundays)', 'Сема дервишей в Галата Мевлевихане (по воскресеньям)', 'religious', 10),
    e('TR-x2', '2026-12-31', '2027-01-01', 'Boğazda Yeni il atəşfəşanlığı', 'New Year fireworks over the Bosphorus', 'Новогодний салют над Босфором', 'holiday'),
    e('TR-x3', '2027-02-08', '2027-03-09', 'Sultanəhmətdə Ramazan bazarı və iftar', 'Ramadan market & iftar in Sultanahmet', 'Рамадан-базар и ифтар в Султанахмете', 'religious', 0, true),
    e('TR-x4', '2027-03-10', '2027-03-12', 'Ramazan bayramı', 'Ramazan Bayramı (Eid al-Fitr)', 'Рамазан-байрам', 'religious', 0, true),
    e('TR-x5', '2027-04-01', '2027-04-30', 'İstanbul Lalə Festivalı (Emirgan parkı)', 'Istanbul Tulip Festival (Emirgan Park)', 'Фестиваль тюльпанов (парк Эмирган)', 'festival', 0, true),
    e('TR-x6', '2027-04-08', '2027-04-18', 'İstanbul Film Festivalı', 'Istanbul Film Festival', 'Стамбульский кинофестиваль', 'film', 8),
    e('TR-x7', '2027-05-16', '2027-05-19', 'Qurban bayramı', 'Kurban Bayramı (Eid al-Adha)', 'Курбан-байрам', 'religious', 0, true),
    e('TR-x8', '2027-07-01', '2027-07-20', 'İstanbul Caz Festivalı', 'Istanbul Jazz Festival', 'Стамбульский джазовый фестиваль', 'concert', 30, true),
    e('TR-x9', '2027-10-29', '2027-10-29', 'Cümhuriyyət Günü atəşfəşanlığı', 'Republic Day fireworks', 'Салют в День Республики', 'holiday'),
    e('TR-p1', '2027-05-05', '2027-05-06', 'Hıdırellez: bahar şənliyi', 'Hıdırellez spring festival', 'Хыдырэллез: весенний праздник', 'festival', NO_PRICE),
    e('TR-p2', '2026-10-22', '2026-12-03', 'İstanbul Teatr Festivalı', 'Istanbul Theatre Festival', 'Стамбульский театральный фестиваль', 'festival', NO_PRICE),
    e('TR-p3', ...ALL_YEAR, 'Boğazda qayıq turu', 'Bosphorus boat cruise', 'Прогулка на лодке по Босфору', 'city', NO_PRICE),
    e('TR-p4', ...TBA, 'Dilək fənərləri gecəsi', 'Wish lantern night', 'Ночь небесных фонариков', 'festival', NO_PRICE),
    e('TR-r1', '2026-09-29', '2027-01-31', 'Frank Bowling sərgisi (Pera muzeyi)', 'Frank Bowling (Pera Museum)', 'Фрэнк Боулинг (музей Пера)', 'exhibition', NO_PRICE),
    e('TR-r2', '2026-06-25', '2026-12-27', 'Yoko Ono sərgisi (Sakıp Sabancı muzeyi)', 'Yoko Ono (Sakıp Sabancı Museum)', 'Йоко Оно (музей Сакыпа Сабанджи)', 'exhibition', NO_PRICE),
    e('TR-r3', '2026-09-19', '2027-03-28', 'Gökyüzü Şekerdendi sərgisi (Arter)', 'Gökyüzü Şekerdendi (Arter)', 'Выставка Gökyüzü Şekerdendi (Arter)', 'exhibition', NO_PRICE),
    e('TR-r4', '2026-12-15', '2026-12-31', '“Şelkunçik” baleti (AKM)', 'The Nutcracker (AKM)', '«Щелкунчик» (AKM)', 'concert', NO_PRICE, true),
    e('TR-r5', '2027-06-09', '2027-06-26', 'İstanbul Musiqi Festivalı', 'Istanbul Music Festival', 'Стамбульский музыкальный фестиваль', 'concert', NO_PRICE, true),
    e('TR-r6', '2027-09-18', '2027-11-14', 'İstanbul Biennalesi', 'Istanbul Biennial', 'Стамбульская биеннале', 'exhibition', NO_PRICE, true),
  ],
  AE: [
    e('AE-x1', '2026-10-15', '2027-05-09', 'Global Village', 'Global Village', 'Global Village', 'city', 7, true),
    e('AE-x2', '2026-12-04', '2027-01-17', 'Dubay Alış-veriş Festivalı (DSF)', 'Dubai Shopping Festival (DSF)', 'Дубайский фестиваль шопинга (DSF)', 'market', 0, true),
    e('AE-x3', '2026-12-31', '2027-01-01', 'Burc Xəlifədə Yeni il atəşfəşanlığı', 'New Year fireworks at Burj Khalifa', 'Новогодний салют у Бурдж-Халифы', 'holiday'),
    e('AE-x4', '2027-02-08', '2027-03-09', 'Ramazan: iftar çadırları və gecə bazarları', 'Ramadan: iftar tents & night markets', 'Рамадан: ифтар-шатры и ночные рынки', 'religious', 0, true),
    e('AE-x5', '2027-03-10', '2027-03-12', 'Ramazan bayramı atəşfəşanlığı', 'Eid al-Fitr fireworks', 'Салют на Ураза-байрам', 'religious', 0, true),
    e('AE-x6', '2027-04-15', '2027-04-18', 'Art Dubai', 'Art Dubai', 'Art Dubai', 'exhibition', 30, true),
    e('AE-x7', '2027-04-23', '2027-05-09', 'Dubay Yemək Festivalı', 'Dubai Food Festival', 'Дубайский гастрономический фестиваль', 'food', 0, true),
    e('AE-x8', '2027-05-16', '2027-05-19', 'Qurban bayramı', 'Eid al-Adha', 'Курбан-байрам', 'religious', 0, true),
    e('AE-x9', '2027-11-15', '2027-11-19', 'Dubai Airshow', 'Dubai Airshow', 'Dubai Airshow', 'exhibition', 60, true),
    e('AE-p1', ...ALL_YEAR, 'Əl-Fahidi tarixi məhəlləsi', 'Al Fahidi historical district', 'Исторический район Аль-Фахиди', 'city', NO_PRICE),
  ],
  FR: [
    e('FR-x1', '2026-11-20', '2027-01-06', 'Milad işıqları: Şanz-Elize və Galeries Lafayette vitrinləri', 'Christmas lights: Champs-Élysées & Galeries Lafayette windows', 'Рождественские огни: Елисейские поля и витрины Galeries Lafayette', 'city', 0, true),
    e('FR-x2', '2026-11-20', '2026-12-27', 'La Défense Milad yarmarkası', 'La Défense Christmas market', 'Рождественская ярмарка в Ла Дефанс', 'market', 0, true),
    e('FR-x3', '2026-12-31', '2027-01-01', 'Şanz-Elizedə Yeni il gecəsi', 'New Year’s Eve on the Champs-Élysées', 'Новогодняя ночь на Елисейских полях', 'holiday'),
    e('FR-x4', '2027-02-14', '2027-02-14', 'Çin Yeni ili paradı (13-cü rayon)', 'Chinese New Year parade (13th arr.)', 'Парад Китайского Нового года (13-й округ)', 'festival', 0, true),
    e('FR-x5', '2027-05-23', '2027-06-06', 'Roland-Garros', 'Roland-Garros', 'Ролан Гаррос', 'sport', 40, true),
    e('FR-x6', '2027-06-21', '2027-06-21', 'Musiqi bayramı: küçələrdə pulsuz konsertlər', 'Fête de la Musique: free street concerts', 'Праздник музыки: бесплатные концерты на улицах', 'concert'),
    e('FR-x7', '2027-07-14', '2027-07-14', 'Bastiliya günü: parad və Eyfel atəşfəşanlığı', 'Bastille Day: parade & Eiffel fireworks', 'День взятия Бастилии: парад и салют у Эйфелевой башни', 'holiday'),
    e('FR-x8', '2027-07-07', '2027-08-22', 'Paris Plages: Sena sahilində çimərlik', 'Paris Plages: beaches on the Seine', 'Paris Plages: пляжи на Сене', 'city', 0, true),
    e('FR-x9', '2027-09-18', '2027-09-19', 'Avropa İrs Günləri: bağlı binalar açılır', 'European Heritage Days: closed buildings open up', 'Дни наследия: открываются закрытые здания', 'exhibition'),
    e('FR-p1', '2027-03-01', '2027-03-09', 'Paris Moda Həftəsi', 'Paris Fashion Week', 'Неделя моды в Париже', 'city', NO_PRICE, true),
    e('FR-p2', ...TBA, 'Nuit Blanche: gecə boyu incəsənət', 'Nuit Blanche: all-night art', 'Нюи Бланш: ночь искусства', 'festival', NO_PRICE),
    e('FR-r1', '2026-12-09', '2027-03-21', 'Girls sərgisi (Grand Palais)', 'Girls: Adolescence, Fashion, Rebellion (Grand Palais)', 'Выставка Girls (Гран-Пале)', 'exhibition', NO_PRICE),
    e('FR-r2', '2026-12-16', '2027-03-21', 'Mika Ninagawa: Alive with Shadows (Grand Palais)', 'Mika Ninagawa: Alive with Shadows (Grand Palais)', 'Mika Ninagawa: Alive with Shadows (Гран-Пале)', 'exhibition', NO_PRICE),
    e('FR-r3', '2026-12-12', '2027-01-06', 'Grand Palais buz meydançası (Grand Palais de Glace)', 'Le Grand Palais de Glace ice rink', 'Каток Le Grand Palais de Glace', 'city', NO_PRICE),
    e('FR-r4', '2026-09-23', '2027-01-17', 'Sezan və biz (Grand Palais)', 'Cezanne and Us (Grand Palais)', '«Сезанн и мы» (Гран-Пале)', 'exhibition', NO_PRICE),
    e('FR-r5', '2026-10-06', '2027-01-31', 'Mary Cassatt (Orse muzeyi)', 'Mary Cassatt (Musée d’Orsay)', 'Мэри Кассат (Музей Орсе)', 'exhibition', NO_PRICE),
    e('FR-r6', '2026-11-10', '2027-04-25', 'Brüssel 1900 (Petit Palais)', 'Brussels 1900 (Petit Palais)', '«Брюссель 1900» (Пти-Пале)', 'exhibition', NO_PRICE),
    e('FR-r7', '2026-12-09', '2026-12-20', 'Orelsan konsertləri (Accor Arena)', 'Orelsan (Accor Arena)', 'Концерты Orelsan (Accor Arena)', 'concert', NO_PRICE, true),
  ],
  ES: [
    e('ES-x1', '2026-11-26', '2027-01-06', 'Madridin Milad işıqları', 'Madrid Christmas lights', 'Рождественские огни Мадрида', 'city', 0, true),
    e('ES-x2', '2026-11-27', '2026-12-31', 'Plasa Mayor Milad yarmarkası', 'Plaza Mayor Christmas market', 'Рождественская ярмарка на Пласа-Майор', 'market', 0, true),
    e('ES-x3', '2026-12-31', '2027-01-01', 'Puerta del Sol: on iki üzüm ənənəsi', 'Puerta del Sol: the twelve grapes', 'Пуэрта-дель-Соль: двенадцать виноградин', 'holiday'),
    e('ES-x4', '2027-01-05', '2027-01-05', 'Üç Padşah paradı (Cabalgata de Reyes)', 'Three Kings parade (Cabalgata de Reyes)', 'Шествие Трёх королей (Кабальгата)', 'festival'),
    e('ES-x5', '2027-03-21', '2027-03-28', 'Semana Santa yürüşləri', 'Semana Santa processions', 'Шествия Страстной недели', 'religious'),
    e('ES-x6', '2027-05-15', '2027-05-15', 'San Isidro: Madridin bayramı', 'San Isidro: Madrid’s patron saint festival', 'Сан-Исидро: праздник покровителя Мадрида', 'festival'),
    e('ES-x7', '2027-07-01', '2027-07-04', 'Madrid Orgullo (MADO)', 'Madrid Pride (MADO)', 'Мадридский прайд (MADO)', 'festival', 0, true),
    e('ES-x8', '2027-07-01', '2027-08-31', 'Veranos de la Villa: yay konsertləri', 'Veranos de la Villa: summer concerts', 'Veranos de la Villa: летние концерты', 'concert', 15, true),
    e('ES-x9', '2027-08-12', '2027-08-15', 'La Paloma bayramı', 'Fiestas de La Paloma', 'Праздник Ла-Палома', 'festival', 0, true),
    e('ES-p1', '2027-02-05', '2027-02-10', 'Madrid karnavalı', 'Madrid Carnival', 'Карнавал в Мадриде', 'festival', NO_PRICE, true),
    e('ES-r1', '2026-10-20', '2027-01-24', 'Dali: Freyd dünyası (Thyssen muzeyi)', 'Dalí: The Freudian Universe (Thyssen)', 'Дали: фрейдистская вселенная (музей Тиссена)', 'exhibition', NO_PRICE),
    e('ES-r2', '2026-10-09', '2027-01-10', 'Mauritshuis şedevrləri (Thyssen muzeyi)', 'Masterpieces from the Mauritshuis (Thyssen)', 'Шедевры Маурицхёйса (музей Тиссена)', 'exhibition', NO_PRICE),
    e('ES-r3', '2026-09-29', '2027-01-17', 'Kenny Scharf (Thyssen muzeyi)', 'Kenny Scharf (Thyssen)', 'Кенни Шарф (музей Тиссена)', 'exhibition', NO_PRICE),
    e('ES-r4', '2026-11-24', '2027-03-07', 'Hans Baldung Grien (Prado muzeyi)', 'Hans Baldung Grien (Prado)', 'Ханс Бальдунг Грин (Прадо)', 'exhibition', NO_PRICE, true),
    e('ES-r5', '2026-12-18', '2026-12-18', 'Miguel Poveda konserti (Movistar Arena)', 'Miguel Poveda (Movistar Arena)', 'Концерт Miguel Poveda (Movistar Arena)', 'concert', NO_PRICE, true),
    e('ES-r6', '2026-12-20', '2026-12-20', 'Hakuna Group Music konserti (Movistar Arena)', 'Hakuna Group Music (Movistar Arena)', 'Концерт Hakuna Group Music (Movistar Arena)', 'concert', NO_PRICE),
  ],
  IT: [
    e('IT-x1', ...ALL_YEAR, 'Papanın çərşənbə auditoriyası (Müqəddəs Pyotr meydanı)', 'Papal general audience on Wednesdays (St. Peter’s Square)', 'Общая аудиенция Папы по средам (пл. Св. Петра)', 'religious'),
    e('IT-x2', '2026-12-01', '2027-01-06', 'Piazza Navona Milad yarmarkası', 'Piazza Navona Christmas market', 'Рождественская ярмарка на пьяцца Навона', 'market', 0, true),
    e('IT-x3', '2026-12-24', '2026-12-24', 'Vatikanda Milad gecəsi ayini', 'Christmas Eve Mass at the Vatican', 'Рождественская месса в Ватикане', 'religious'),
    e('IT-x4', '2026-12-31', '2027-01-01', 'Circo Massimo-da Yeni il konserti', 'New Year’s concert at Circo Massimo', 'Новогодний концерт в Цирке Максимус', 'concert', 0, true),
    e('IT-x5', '2027-01-06', '2027-01-06', 'Befana: Piazza Navonada bayram', 'La Befana at Piazza Navona', 'Бефана на пьяцца Навона', 'holiday'),
    e('IT-x6', '2027-03-28', '2027-03-28', 'Vatikanda Pasxa ayini', 'Easter Mass at the Vatican', 'Пасхальная месса в Ватикане', 'religious'),
    e('IT-x7', '2027-04-21', '2027-04-21', 'Natale di Roma: Romanın doğum günü paradı', 'Natale di Roma: the city’s birthday parade', 'Натале ди Рома: парад в день рождения Рима', 'festival'),
    e('IT-x8', '2027-06-02', '2027-06-02', 'Respublika Günü paradı', 'Republic Day parade', 'Парад в День Республики', 'holiday'),
    e('IT-x9', '2027-10-14', '2027-10-24', 'Roma Kino Festivalı', 'Rome Film Fest', 'Римский кинофестиваль', 'film', 15, true),
    e('IT-p1', '2027-07-17', '2027-07-25', 'Festa de’ Noantri: Trasteverenin bayramı', 'Festa de’ Noantri in Trastevere', 'Феста-де-Ноантри в Трастевере', 'festival', NO_PRICE, true),
    e('IT-r1', '2026-09-15', '2027-02-14', 'Kandinski (Palazzo Bonaparte)', 'Kandinsky (Palazzo Bonaparte)', 'Кандинский (Палаццо Бонапарте)', 'exhibition', NO_PRICE),
    e('IT-r2', '2026-10-09', '2027-02-07', 'Pontormo (Scuderie del Quirinale)', 'Pontormo (Scuderie del Quirinale)', 'Понтормо (Скудерие-дель-Квиринале)', 'exhibition', NO_PRICE),
    e('IT-r3', '2026-10-06', '2027-04-11', 'Keith Haring (Palazzo Braschi)', 'Keith Haring (Palazzo Braschi)', 'Кит Харинг (Палаццо Браски)', 'exhibition', NO_PRICE),
    e('IT-r4', '2026-12-17', '2026-12-31', '“Qu gölü” baleti (Roma Opera Teatrı)', 'Swan Lake (Teatro dell’Opera di Roma)', '«Лебединое озеро» (Римская опера)', 'concert', NO_PRICE),
    e('IT-r5', '2026-12-17', '2026-12-17', 'Il Volo konserti (Palazzo dello Sport)', 'Il Volo (Palazzo dello Sport)', 'Концерт Il Volo (Палаццо-делло-Спорт)', 'concert', NO_PRICE, true),
  ],
  GB: [
    e('GB-x1', '2026-11-20', '2027-01-03', 'Hyde Park Winter Wonderland', 'Hyde Park Winter Wonderland', 'Hyde Park Winter Wonderland', 'market', 10, true),
    e('GB-x2', '2026-11-10', '2027-01-06', 'Oxford və Regent küçələrində Milad işıqları', 'Oxford & Regent Street Christmas lights', 'Рождественские огни на Оксфорд- и Риджент-стрит', 'city', 0, true),
    e('GB-x3', '2026-12-31', '2027-01-01', 'Temza üzərində Yeni il atəşfəşanlığı (biletlə)', 'New Year fireworks on the Thames (ticketed)', 'Новогодний салют над Темзой (по билетам)', 'holiday', 25),
    e('GB-x4', '2027-02-07', '2027-02-07', 'Trafalqar meydanında Çin Yeni ili', 'Chinese New Year in Trafalgar Square', 'Китайский Новый год на Трафальгарской площади', 'festival', 0, true),
    e('GB-x5', '2027-05-18', '2027-05-22', 'Chelsea Flower Show', 'Chelsea Flower Show', 'Выставка цветов в Челси', 'exhibition', 80, true),
    e('GB-x6', '2027-06-12', '2027-06-12', 'Trooping the Colour: Kralın paradı', 'Trooping the Colour: the King’s parade', 'Вынос знамени: парад короля', 'holiday', 0, true),
    e('GB-x7', '2027-06-28', '2027-07-11', 'Wimbledon', 'Wimbledon', 'Уимблдон', 'sport', 60, true),
    e('GB-x8', '2027-08-29', '2027-08-30', 'Notting Hill Karnavalı', 'Notting Hill Carnival', 'Карнавал в Ноттинг-Хилле', 'festival'),
    e('GB-x9', '2027-11-05', '2027-11-05', 'Bonfire Night: tonqal və atəşfəşanlıq', 'Bonfire Night: bonfires & fireworks', 'Ночь костров: костры и фейерверки', 'holiday'),
  ],
  US: [
    e('US-x1', '2026-12-02', '2027-01-15', 'Rockefeller Center Milad ağacı', 'Rockefeller Center Christmas tree', 'Рождественская ёлка в Рокфеллер-центре', 'city', 0, true),
    e('US-x2', '2026-10-30', '2027-03-07', 'Bryant Park Winter Village: pulsuz konki meydançası', 'Bryant Park Winter Village: free ice rink', 'Bryant Park Winter Village: бесплатный каток', 'market', 0, true),
    e('US-x3', '2026-11-13', '2027-01-03', 'Radio City Christmas Spectacular', 'Radio City Christmas Spectacular', 'Рождественское шоу в Radio City', 'concert', 80, true),
    e('US-x4', '2026-12-31', '2027-01-01', 'Tayms-skverdə Yeni il şarı', 'Times Square New Year’s Eve ball drop', 'Новогодний шар на Таймс-сквер', 'holiday'),
    e('US-x5', '2027-02-14', '2027-02-14', 'Çinataunda Ay Yeni ili paradı', 'Lunar New Year parade in Chinatown', 'Парад Лунного Нового года в Чайнатауне', 'festival', 0, true),
    e('US-x6', '2027-03-17', '2027-03-17', 'Müqəddəs Patrik günü paradı', 'St. Patrick’s Day Parade', 'Парад в День святого Патрика', 'festival'),
    e('US-x7', '2027-07-04', '2027-07-04', 'Macy’s 4 İyul atəşfəşanlığı', 'Macy’s 4th of July fireworks', 'Салют Macy’s 4 июля', 'holiday'),
    e('US-x8', '2027-08-30', '2027-09-12', 'US Open tennis', 'US Open tennis', 'Открытый чемпионат США по теннису', 'sport', 70, true),
    e('US-x9', '2027-11-07', '2027-11-07', 'Nyu-York marafonu', 'New York City Marathon', 'Нью-Йоркский марафон', 'sport'),
    e('US-x10', '2027-11-25', '2027-11-25', 'Macy’s Şükran günü paradı', 'Macy’s Thanksgiving Day Parade', 'Парад Macy’s в День благодарения', 'holiday'),
    e('US-p1', '2027-06-01', '2027-09-15', 'SummerStage: Central Parkda konsertlər', 'SummerStage concerts in Central Park', 'Концерты SummerStage в Центральном парке', 'concert', NO_PRICE, true),
    e('US-p2', '2027-10-31', '2027-10-31', 'Qrinviç-Villicdə Halloween paradı', 'Village Halloween Parade', 'Хеллоуинский парад в Гринвич-Виллидж', 'city', NO_PRICE),
  ],
  JP: [
    e('JP-x1', '2026-12-15', '2026-12-16', 'Setagaya Boro-ichi köhnə əşyalar bazarı', 'Setagaya Boro-ichi flea market', 'Блошиный рынок Борo-ити в Сэтагая', 'market'),
    e('JP-x2', '2026-12-31', '2027-01-01', 'Joya no kane: məbədlərdə 108 zəng', 'Joya no kane: 108 temple bells', 'Дзёя-но канэ: 108 ударов колокола', 'religious'),
    e('JP-x3', '2027-01-01', '2027-01-03', 'Hatsumōde: Meiji Jingū-da ilk ziyarət', 'Hatsumōde: first shrine visit at Meiji Jingū', 'Хацумодэ: первый визит в святилище Мэйдзи', 'religious'),
    e('JP-x4', '2027-01-02', '2027-01-02', 'İmperator sarayında Yeni il salamlaşması', 'New Year greeting at the Imperial Palace', 'Новогоднее приветствие в Императорском дворце', 'holiday'),
    e('JP-x5', '2027-02-03', '2027-02-03', 'Setsubun: Sensō-ji-də lobya atmaq', 'Setsubun: bean-throwing at Sensō-ji', 'Сэцубун: разбрасывание бобов в Сэнсо-дзи', 'festival'),
    e('JP-x6', '2027-03-25', '2027-04-07', 'Sakura mövsümü: Ueno və Çidorigafuçi', 'Cherry blossoms: Ueno & Chidorigafuchi', 'Сакура: Уэно и Тидоригафути', 'city', 0, true),
    e('JP-x7', '2027-05-14', '2027-05-16', 'Sanja Matsuri (Asakusa)', 'Sanja Matsuri (Asakusa)', 'Санджа-мацури (Асакуса)', 'festival', 0, true),
    e('JP-x8', '2027-07-31', '2027-07-31', 'Sumida çayı atəşfəşanlığı', 'Sumida River fireworks', 'Фейерверк на реке Сумида', 'festival'),
    e('JP-x9', '2027-09-23', '2027-09-26', 'Tokyo Game Show', 'Tokyo Game Show', 'Tokyo Game Show', 'exhibition', 20, true),
    e('JP-p1', '2027-03-27', '2027-03-28', 'AnimeJapan (Tokyo Big Sight)', 'AnimeJapan (Tokyo Big Sight)', 'AnimeJapan (Tokyo Big Sight)', 'exhibition', NO_PRICE, true),
    e('JP-p2', '2027-08-13', '2027-08-15', 'Fukaqava Haçiman Matsuri: su atma festivalı', 'Fukagawa Hachiman Matsuri: water-splashing festival', 'Фукагава Хатиман Мацури: праздник с обливанием', 'festival', NO_PRICE, true),
    e('JP-p3', '2027-05-13', '2027-05-16', 'Kanda Matsuri', 'Kanda Matsuri', 'Канда Мацури', 'festival', NO_PRICE, true),
    e('JP-p4', '2026-11-15', '2027-02-14', 'Tokionun qış işıqlandırmaları', 'Tokyo winter illuminations', 'Зимняя иллюминация Токио', 'city', NO_PRICE, true),
    e('JP-r1', '2026-12-19', '2026-12-20', 'Jump Festa 2027 (Makuhari Messe, əvvəlcədən qeydiyyatla)', 'Jump Festa 2027 (Makuhari Messe, advance registration)', 'Jump Festa 2027 (Makuhari Messe, по предварительной регистрации)', 'festival'),
    e('JP-r2', '2026-12-11', '2026-12-13', 'Tokyo Comic Con 2026 (Makuhari Messe)', 'Tokyo Comic Con 2026 (Makuhari Messe)', 'Tokyo Comic Con 2026 (Makuhari Messe)', 'festival', NO_PRICE),
    e('JP-r3', '2026-12-13', '2026-12-15', 'BIGBANG konserti (Tokyo Dome)', 'BIGBANG at Tokyo Dome', 'Концерт BIGBANG (Tokyo Dome)', 'concert', NO_PRICE),
    e('JP-r4', '2026-11-03', '2027-01-24', 'İmperator xəzinələri (Sannomaru Shōzōkan muzeyi)', 'Imperial Treasures (Sannomaru Shōzōkan)', 'Императорские сокровища (музей Санномару Сёдзокан)', 'exhibition', NO_PRICE),
    e('JP-r5', '2026-12-05', '2027-01-17', 'Carved Lacquer sərgisi (Nezu muzeyi)', 'Carved Lacquer (Nezu Museum)', 'Выставка «Резной лак» (музей Нэдзу)', 'exhibition', NO_PRICE),
    e('JP-r6', '2026-12-29', '2026-12-31', 'Comic Market 109 (Tokyo Big Sight)', 'Comic Market 109 (Tokyo Big Sight)', 'Comic Market 109 (Tokyo Big Sight)', 'festival', NO_PRICE),
  ],
  CN: [
    e('CN-x1', ...ALL_YEAR, 'Tyananmen meydanında sübh bayraq qaldırılması', 'Dawn flag-raising at Tiananmen Square', 'Подъём флага на рассвете на площади Тяньаньмэнь', 'city'),
    e('CN-x2', '2026-12-20', '2027-02-15', 'Şıçahayda buz üstündə konki', 'Ice skating on Shichahai lakes', 'Каток на озёрах Шичахай', 'sport', 10, true),
    e('CN-x3', '2027-02-06', '2027-02-11', 'Bahar bayramı: Ditan parkında məbəd yarmarkası', 'Spring Festival temple fair at Ditan Park', 'Храмовая ярмарка Праздника весны в парке Дитань', 'festival', 2, true),
    e('CN-x4', '2027-02-20', '2027-02-20', 'Fənərlər bayramı', 'Lantern Festival', 'Праздник фонарей', 'festival', 0, true),
    e('CN-x5', '2027-04-16', '2027-04-23', 'Pekin Beynəlxalq Kino Festivalı', 'Beijing International Film Festival', 'Пекинский международный кинофестиваль', 'film', 8, true),
    e('CN-x6', '2027-05-01', '2027-05-03', 'Strawberry Music Festival', 'Strawberry Music Festival', 'Музыкальный фестиваль Strawberry', 'concert', 50, true),
    e('CN-x7', '2027-06-09', '2027-06-09', 'Əjdaha qayığı bayramı', 'Dragon Boat Festival', 'Праздник драконьих лодок', 'festival', 0, true),
    e('CN-x8', '2027-09-15', '2027-09-15', 'Payız ortası bayramı (ay peçenyesi)', 'Mid-Autumn Festival (mooncakes)', 'Праздник середины осени (лунные пряники)', 'holiday', 0, true),
    e('CN-x9', '2027-10-01', '2027-10-07', 'Milli Gün: "Qızıl həftə"', 'National Day “Golden Week”', 'День образования КНР: «Золотая неделя»', 'holiday'),
    e('CN-p1', '2027-02-06', '2027-02-12', 'Çanqdyan məbəd yarmarkası (Liulichan)', 'Changdian temple fair (Liulichang)', 'Храмовая ярмарка Чандянь (Люличан)', 'market', NO_PRICE, true),
    e('CN-p2', '2027-04-05', '2027-04-05', 'Tsinmin bayramı', 'Qingming Festival (Tomb-Sweeping Day)', 'Праздник Цинмин', 'holiday', NO_PRICE),
    e('CN-p3', '2027-10-15', '2027-11-10', 'Syanşanda qırmızı yarpaqlar festivalı', 'Xiangshan red leaves festival', 'Фестиваль красных листьев в Сяншане', 'festival', NO_PRICE, true),
    e('CN-r1', '2026-07-14', '2027-01-31', 'Carsten Höller: Two (UCCA, 798)', 'Carsten Höller: Two (UCCA, 798)', 'Carsten Höller: Two (UCCA, 798)', 'exhibition', NO_PRICE),
    e('CN-r2', '2026-12-18', '2026-12-19', 'NCPA xorunun konserti', 'NCPA Chorus concert', 'Концерт хора NCPA', 'concert', NO_PRICE),
    e('CN-r3', '2026-12-22', '2026-12-22', 'Maler, 9-cu simfoniya (NCPA)', 'Mahler Symphony No. 9 (NCPA)', 'Малер, симфония № 9 (NCPA)', 'concert', NO_PRICE, true),
  ],
  TH: [
    e('TH-x1', ...ALL_YEAR, 'Rajadamnern stadionunda Muay Thai döyüşləri', 'Muay Thai fights at Rajadamnern Stadium', 'Бои муай-тай на стадионе Раджадамнерн', 'sport', 50),
    e('TH-x2', '2026-11-20', '2027-01-05', 'CentralWorld və ICONSIAM-da Yeni il işıqları', 'Festive lights at CentralWorld & ICONSIAM', 'Праздничные огни в CentralWorld и ICONSIAM', 'city', 0, true),
    e('TH-x3', '2026-12-31', '2027-01-01', 'Çao Phraya çayı üzərində Yeni il atəşfəşanlığı', 'New Year fireworks over the Chao Phraya', 'Новогодний салют над рекой Чао Прайя', 'holiday'),
    e('TH-x4', '2027-02-06', '2027-02-08', 'Yavaratda Çin Yeni ili', 'Chinese New Year in Yaowarat', 'Китайский Новый год в Яоварате', 'festival', 0, true),
    e('TH-x5', '2027-01-30', '2027-02-07', 'Bangkok Design Week', 'Bangkok Design Week', 'Bangkok Design Week', 'exhibition', 0, true),
    e('TH-x6', '2027-02-20', '2027-02-20', 'Makha Bucha: məbədlərdə şamlı yürüş', 'Makha Bucha: candlelit temple walks', 'Макха Бучха: шествия со свечами в храмах', 'religious', 0, true),
    e('TH-x7', '2027-04-13', '2027-04-15', 'Songkran: su festivalı', 'Songkran water festival', 'Сонгкран: водный фестиваль', 'festival'),
    e('TH-x8', '2027-10-01', '2027-10-09', 'Vegetarian festivalı (Yavarat)', 'Vegetarian Festival (Yaowarat)', 'Вегетарианский фестиваль (Яоварат)', 'food', 0, true),
    e('TH-x9', '2027-11-13', '2027-11-13', 'Loy Krathong: suya fənər buraxmaq', 'Loy Krathong: floating lanterns', 'Лой Кратонг: плавучие фонарики', 'festival', 0, true),
    e('TH-p1', '2027-09-10', '2027-10-15', 'Banqkok Beynəlxalq Rəqs və Musiqi Festivalı', 'Bangkok International Festival of Dance & Music', 'Международный фестиваль танца и музыки в Бангкоке', 'concert', NO_PRICE, true),
  ],
  EG: [
    e('EG-x1', ...ALL_YEAR, 'Vəkalət əl-Ğuridə Tənnura sufi rəqsi', 'Al-Tannoura Sufi dance at Wekalet el-Ghouri', 'Суфийский танец Таннура в Векалет аль-Гури', 'concert', 3),
    e('EG-x2', '2027-01-07', '2027-01-07', 'Kopt Miladı', 'Coptic Christmas', 'Коптское Рождество', 'religious'),
    e('EG-x3', '2027-01-22', '2027-02-04', 'Qahirə Beynəlxalq Kitab Sərgisi', 'Cairo International Book Fair', 'Каирская международная книжная ярмарка', 'exhibition', 1, true),
    e('EG-x4', '2027-02-08', '2027-03-09', 'Ramazan: fanuslar və iftar süfrələri', 'Ramadan: lanterns & iftar tables', 'Рамадан: фонари фанус и ифтар', 'religious', 0, true),
    e('EG-x5', '2027-03-10', '2027-03-12', 'Ramazan bayramı', 'Eid al-Fitr', 'Ураза-байрам', 'religious', 0, true),
    e('EG-x6', '2027-05-03', '2027-05-03', 'Şəm ən-Nəsim: bahar bayramı', 'Sham el-Nessim spring festival', 'Шам эль-Нессим: праздник весны', 'holiday'),
    e('EG-x7', '2027-05-16', '2027-05-19', 'Qurban bayramı', 'Eid al-Adha', 'Курбан-байрам', 'religious', 0, true),
    e('EG-x8', '2027-10-07', '2027-10-09', 'Cairo Jazz Festival', 'Cairo Jazz Festival', 'Каирский джазовый фестиваль', 'concert', 15, true),
    e('EG-x9', '2027-11-12', '2027-11-21', 'Qahirə Beynəlxalq Kino Festivalı', 'Cairo International Film Festival', 'Каирский международный кинофестиваль', 'film', 5, true),
    e('EG-p1', ...TBA, 'D-CAF: müasir incəsənət festivalı', 'D-CAF: Downtown Contemporary Arts Festival', 'D-CAF: фестиваль современного искусства', 'festival', NO_PRICE),
  ],
  MX: [
    e('MX-x1', ...ALL_YEAR, 'Arena Mexico-da lucha libre', 'Lucha libre at Arena México', 'Луча либре на Арене Мехико', 'sport', 10),
    e('MX-x2', '2026-12-16', '2026-12-24', 'Las Posadas: Milad gecələri və pinyata', 'Las Posadas: Christmas nights & piñatas', 'Лас Посадас: рождественские вечера и пиньяты', 'festival'),
    e('MX-x3', '2026-12-01', '2027-01-06', 'Sokaloda Milad bəzəkləri və konki meydançası', 'Christmas decorations & ice rink at the Zócalo', 'Рождественское убранство и каток на Сокало', 'city', 0, true),
    e('MX-x4', '2027-01-06', '2027-01-06', 'Día de Reyes: rosca de reyes çörəyi', 'Día de Reyes: rosca de reyes bread', 'День волхвов: хлеб роска де рейес', 'holiday'),
    e('MX-x5', '2027-03-13', '2027-03-14', 'Vive Latino festivalı', 'Vive Latino festival', 'Фестиваль Vive Latino', 'concert', 80, true),
    e('MX-x6', '2027-03-21', '2027-03-28', 'Semana Santa: İztapalapada Həzrəti İsa tamaşası', 'Holy Week: Passion play in Iztapalapa', 'Страстная неделя: мистерия в Истапалапе', 'religious'),
    e('MX-x7', '2027-09-15', '2027-09-16', 'Müstəqillik Günü: "El Grito" Sokaloda', 'Independence Day: “El Grito” at the Zócalo', 'День независимости: «Эль Грито» на Сокало', 'holiday'),
    e('MX-x8', '2027-10-30', '2027-11-02', 'Día de Muertos: parad və qurbangahlar', 'Día de Muertos: parade & altars', 'День мёртвых: парад и алтари', 'festival', 0, true),
    e('MX-x9', '2026-12-12', '2026-12-12', 'Qvadalupe Bakirəsi günü: Bazilikaya ziyarət', 'Virgin of Guadalupe Day: pilgrimage to the Basilica', 'День Девы Гваделупской: паломничество к базилике', 'religious'),
    e('MX-p1', ...TBA, 'Tarixi Mərkəz Festivalı', 'Festival del Centro Histórico', 'Фестиваль Исторического центра', 'festival', NO_PRICE),
  ],
  MA: [
    e('MA-x1', ...ALL_YEAR, 'Cəmaə əl-Fnada axşam nağılçıları və musiqiçilər', 'Evening storytellers & musicians on Jemaa el-Fnaa', 'Вечерние сказители и музыканты на Джемаа-эль-Фна', 'city'),
    e('MA-x2', '2026-11-27', '2026-12-05', 'Marrakeş Beynəlxalq Kino Festivalı', 'Marrakech International Film Festival', 'Международный кинофестиваль в Марракеше', 'film', 0, true),
    e('MA-x3', '2027-01-14', '2027-01-14', 'Yennayer: Amazigh Yeni ili', 'Yennayer: Amazigh New Year', 'Йеннайер: амазигский Новый год', 'holiday'),
    e('MA-x4', '2027-01-31', '2027-01-31', 'Marrakeş marafonu', 'Marrakech Marathon', 'Марракешский марафон', 'sport', 50, true),
    e('MA-x5', '2027-02-08', '2027-03-09', 'Ramazan: iftar və gecə həyatı mədinədə', 'Ramadan: iftar & late nights in the medina', 'Рамадан: ифтар и ночная жизнь медины', 'religious', 0, true),
    e('MA-x6', '2027-03-10', '2027-03-11', 'Ramazan bayramı', 'Eid al-Fitr', 'Ураза-байрам', 'religious', 0, true),
    e('MA-x7', '2027-05-16', '2027-05-18', 'Qurban bayramı', 'Eid al-Adha', 'Курбан-байрам', 'religious', 0, true),
    e('MA-x8', '2027-07-01', '2027-07-05', 'Milli Xalq Sənəti Festivalı', 'National Festival of Popular Arts', 'Национальный фестиваль народного искусства', 'festival', 5, true),
    e('MA-x9', '2027-07-30', '2027-07-30', 'Taxt Günü', 'Throne Day', 'День трона', 'holiday'),
  ],
  CA: [
    e('CA-x1', '2026-10-10', '2027-04-17', 'NHL: Maple Leafs ev oyunları', 'NHL: Maple Leafs home games', 'НХЛ: домашние матчи Maple Leafs', 'sport', 120, true),
    e('CA-x2', '2026-11-13', '2026-12-31', 'Distillery Winter Village', 'Distillery Winter Village', 'Distillery Winter Village', 'market', 0, true),
    e('CA-x3', '2026-11-28', '2027-03-07', 'Nathan Phillips meydanında konki və işıqlar', 'Skating & lights at Nathan Phillips Square', 'Каток и огни на площади Натана Филлипса', 'city', 0, true),
    e('CA-x4', '2026-12-31', '2027-01-01', 'Nathan Phillips meydanında Yeni il gecəsi', 'New Year’s Eve at Nathan Phillips Square', 'Новогодняя ночь на площади Натана Филлипса', 'holiday'),
    e('CA-x5', '2027-01-29', '2027-02-11', 'Winterlicious: restoranlarda xüsusi menyu', 'Winterlicious: prix-fixe restaurant menus', 'Winterlicious: специальные меню в ресторанах', 'food', 40, true),
    e('CA-x6', '2027-07-01', '2027-07-01', 'Kanada Günü atəşfəşanlığı', 'Canada Day fireworks', 'Салют в День Канады', 'holiday'),
    e('CA-x7', '2027-07-31', '2027-07-31', 'Toronto Karib Karnavalı paradı', 'Toronto Caribbean Carnival parade', 'Парад Карибского карнавала в Торонто', 'festival', 30),
    e('CA-x8', '2027-08-20', '2027-09-06', 'Canadian National Exhibition (CNE)', 'Canadian National Exhibition (CNE)', 'Канадская национальная выставка (CNE)', 'festival', 25, true),
    e('CA-x9', '2027-09-09', '2027-09-19', 'Toronto Beynəlxalq Kino Festivalı (TIFF)', 'Toronto International Film Festival (TIFF)', 'Международный кинофестиваль в Торонто (TIFF)', 'film', 30, true),
    e('CA-p1', '2027-10-02', '2027-10-02', 'Nuit Blanche: gecə boyu incəsənət', 'Nuit Blanche Toronto: all-night art', 'Нюи Бланш в Торонто: ночь искусства', 'festival', NO_PRICE, true),
  ],
};
