// Sample demo data for the Azerbaijan → Japan (Tokyo) journey.
// Names, ratings and prices are SAMPLE values; the real app replaces them with
// pre-generated comparisons (Claude batch), Google Places/Routes and events APIs.
import type { Language } from '../i18n/strings';
import type { Price } from './money';

type L = Record<Language, string>;
const l = (az: string, en: string, ru: string): L => ({ az, en, ru });

export type Severity = 'high' | 'medium' | 'low';
export type DiffItem = { severity: Severity; title: L; detail: L };
export type DiffGroup = { key: 'taboos' | 'etiquette' | 'rules'; items: DiffItem[] };

export const comparisonAZJP = {
  home: 'AZ',
  dest: 'JP',
  distance: 72,
  groups: [
    { key: 'taboos', items: [
      { severity: 'high', title: l('Çöpçükləri düyüyə şaquli sancmayın', 'Don’t stick chopsticks upright in rice', 'Не втыкайте палочки вертикально в рис'),
        detail: l('Dəfn mərasimini xatırladır.', 'It recalls a funeral ritual.', 'Это напоминает похоронный обряд.') },
    ] },
    { key: 'etiquette', items: [
      { severity: 'medium', title: l('Bəxşiş verilmir', 'No tipping', 'Чаевые не дают'),
        detail: l('Restoranda və taksidə artıq pul qaytarıla bilər.', 'Extra money may be returned at restaurants and in taxis.', 'В ресторане и такси лишние деньги могут вернуть.') },
      { severity: 'medium', title: l('Qatarda telefonla danışılmır', 'No phone calls on trains', 'В поезде не говорят по телефону'),
        detail: l('Səsi söndürün, yazışma ilə kifayətlənin.', 'Switch to silent and stick to texting.', 'Выключите звук, пишите сообщения.') },
      { severity: 'low', title: l('Salamlaşmada baş əyilir', 'People bow when greeting', 'При приветствии кланяются'),
        detail: l('Əl sıxmaq əcnəbilərlə qəbul olunur.', 'Handshakes are fine with foreigners.', 'С иностранцами рукопожатие допустимо.') },
    ] },
    { key: 'rules', items: [
      { severity: 'medium', title: l('Küçədə gedə-gedə yemək qəbul edilmir', 'Avoid eating while walking', 'Не принято есть на ходу'),
        detail: l('Aldığınız yerdə dayanıb yeyin.', 'Eat where you bought it.', 'Ешьте там, где купили.') },
    ] },
  ] as DiffGroup[],
  similarities: [
    { title: l('Evdə ayaqqabı çıxarılır', 'Shoes off at home', 'Дома снимают обувь'), detail: l('Hər iki ölkədə evə ayaqqabı ilə girilmir.', 'In both countries you don’t wear shoes indoors.', 'В обеих странах в доме не ходят в обуви.') },
    { title: l('Böyüklərə hörmət', 'Respect for elders', 'Уважение к старшим'), detail: l('Yaşlılara ilk söz və yer verilir.', 'Elders speak first and get the best seat.', 'Старшим первое слово и лучшее место.') },
    { title: l('Qonaqpərvərlik', 'Hospitality', 'Гостеприимство'), detail: l('Qonağa diqqət və ikram vacibdir.', 'Taking care of guests matters a lot.', 'Забота о госте очень важна.') },
    { title: l('Çay mədəniyyəti', 'Tea culture', 'Культура чая'), detail: l('Çay gündəlik ünsiyyətin bir hissəsidir.', 'Tea is part of everyday social life.', 'Чай — часть повседневного общения.') },
  ],
};

export type Diet = 'halal' | 'vegetarian' | 'vegan' | 'gluten_free';
export type Restaurant = {
  id: string; mode: 'familiar' | 'local'; name: string; kind: L; distanceM: number;
  rating: number; reviews: number; price: Price; diets: Diet[]; openNow: boolean; top?: boolean;
};

export const restaurants: Restaurant[] = [
  { id: 'r1', mode: 'familiar', name: '[Restoran 1]', kind: l('Türk mətbəxi', 'Turkish', 'Турецкая кухня'), distanceM: 350, rating: 4.6, reviews: 1240, price: { amount: 1500, max: 2500, currency: 'JPY', approx: true }, diets: ['halal'], openNow: true, top: true },
  { id: 'r2', mode: 'familiar', name: '[Restoran 2]', kind: l('Gürcü mətbəxi', 'Georgian', 'Грузинская кухня'), distanceM: 800, rating: 4.5, reviews: 410, price: { amount: 2000, max: 3500, currency: 'JPY', approx: true }, diets: ['vegetarian'], openNow: true },
  { id: 'r3', mode: 'familiar', name: '[Restoran 3]', kind: l('Fars mətbəxi', 'Persian', 'Персидская кухня'), distanceM: 1200, rating: 4.4, reviews: 286, price: { amount: 1800, max: 3000, currency: 'JPY', approx: true }, diets: ['halal', 'vegetarian'], openNow: false },
  { id: 'r4', mode: 'familiar', name: '[Restoran 4]', kind: l('Kabab · halal', 'Kebab · halal', 'Кебаб · халяль'), distanceM: 1400, rating: 4.3, reviews: 692, price: { amount: 1000, max: 1800, currency: 'JPY', approx: true }, diets: ['halal', 'gluten_free'], openNow: true },
  { id: 'r5', mode: 'local', name: '[Restoran 5]', kind: l('Ramen', 'Ramen', 'Рамен'), distanceM: 200, rating: 4.7, reviews: 2030, price: { amount: 1000, max: 1500, currency: 'JPY', approx: true }, diets: [], openNow: true, top: true },
  { id: 'r6', mode: 'local', name: '[Restoran 6]', kind: l('İzakaya', 'Izakaya', 'Идзакая'), distanceM: 650, rating: 4.5, reviews: 870, price: { amount: 3000, max: 5000, currency: 'JPY', approx: true }, diets: [], openNow: true },
  { id: 'r7', mode: 'local', name: '[Restoran 7]', kind: l('Suşi', 'Sushi', 'Суши'), distanceM: 900, rating: 4.6, reviews: 1115, price: { amount: 2500, max: 4000, currency: 'JPY', approx: true }, diets: ['gluten_free'], openNow: true },
  { id: 'r8', mode: 'local', name: '[Restoran 8]', kind: l('Şojin ryori (vegan)', 'Shojin ryori (vegan)', 'Сёдзин рёри (веган)'), distanceM: 1300, rating: 4.4, reviews: 354, price: { amount: 2000, max: 3000, currency: 'JPY', approx: true }, diets: ['vegetarian', 'vegan'], openNow: true },
];

export type EventItem = { id: string; start: string; end: string; date: L; title: L; category: L; price: Price; ticketUrl?: string };
export const events: EventItem[] = [
  { id: 'e1', start: '2026-12-17', end: '2026-12-19', date: l('17–19 DEK', '17–19 DEC', '17–19 ДЕК'), title: l('Hagoita-ichi bazarı, Sensō-ji', 'Hagoita-ichi fair, Sensō-ji', 'Ярмарка Хагоита-ити, Сэнсо-дзи'), category: l('Festival', 'Festival', 'Фестиваль'), price: { amount: 0, currency: 'JPY' } },
  { id: 'e2', start: '2026-12-16', end: '2026-12-16', date: l('16 DEK', '16 DEC', '16 ДЕК'), title: l('[Tədbir adı] · konsert', '[Event name] · concert', '[Название] · концерт'), category: l('Konsert', 'Concert', 'Концерт'), price: { amount: 6500, currency: 'JPY', approx: true }, ticketUrl: 'https://t.pia.jp/' },
  { id: 'e3', start: '2026-11-15', end: '2027-02-15', date: l('NOY – FEV', 'NOV – FEB', 'НОЯ – ФЕВ'), title: l('Marunouchi qış işıqlandırması', 'Marunouchi winter illumination', 'Зимняя иллюминация Маруноути'), category: l('Şəhər', 'City', 'Город'), price: { amount: 0, currency: 'JPY' } },
  { id: 'e4', start: '2026-12-31', end: '2027-01-01', date: l('31 DEK', '31 DEC', '31 ДЕК'), title: l('[Tədbir adı] · Yeni il gecəsi', '[Event name] · New Year’s Eve', '[Название] · Новогодняя ночь'), category: l('Bayram', 'Holiday', 'Праздник'), price: { amount: 4000, currency: 'JPY', approx: true }, ticketUrl: 'https://t.pia.jp/' },
];

/** True when the event overlaps the trip dates (ISO strings compare correctly). */
export const overlapsTrip = (e: EventItem, trip: { start: string; end: string }) => e.start <= trip.end && e.end >= trip.start;

export type Attraction = {
  id: string; short: L; name: L; category: 'temple' | 'museum' | 'park' | 'landmark';
  lat: number; lng: number; mins: number; price: Price; mapX: number; mapY: number;
};

export const HOTEL = { lat: 35.6812, lng: 139.7671 };

export const attractions: Attraction[] = [
  { id: 'senso', short: l('Sensō-ji', 'Sensō-ji', 'Сэнсо-дзи'), name: l('Sensō-ji məbədi', 'Sensō-ji Temple', 'Храм Сэнсо-дзи'), category: 'temple', lat: 35.7148, lng: 139.7967, mins: 60, price: { amount: 0, currency: 'JPY' }, mapX: 0.52, mapY: 0.2 },
  { id: 'skytree', short: l('Skytree', 'Skytree', 'Скайтри'), name: l('Tokyo Skytree', 'Tokyo Skytree', 'Токио Скайтри'), category: 'landmark', lat: 35.7101, lng: 139.8107, mins: 90, price: { amount: 2100, currency: 'JPY', approx: true }, mapX: 0.66, mapY: 0.27 },
  { id: 'ueno', short: l('Ueno parkı', 'Ueno Park', 'Парк Уэно'), name: l('Ueno parkı', 'Ueno Park', 'Парк Уэно'), category: 'park', lat: 35.7156, lng: 139.7745, mins: 45, price: { amount: 0, currency: 'JPY' }, mapX: 0.12, mapY: 0.25 },
  { id: 'museum', short: l('Milli muzey', 'National Museum', 'Нац. музей'), name: l('Tokio Milli Muzeyi', 'Tokyo National Museum', 'Токийский национальный музей'), category: 'museum', lat: 35.7188, lng: 139.7765, mins: 90, price: { amount: 1000, currency: 'JPY', approx: true }, mapX: 0.16, mapY: 0.33 },
  { id: 'meiji', short: l('Meiji Jingū', 'Meiji Jingū', 'Мэйдзи Дзингу'), name: l('Meiji Jingū', 'Meiji Jingū', 'Святилище Мэйдзи'), category: 'temple', lat: 35.6764, lng: 139.6993, mins: 60, price: { amount: 0, currency: 'JPY' }, mapX: 0.07, mapY: 0.41 },
  { id: 'shibuya', short: l('Shibuya', 'Shibuya', 'Сибуя'), name: l('Shibuya keçidi', 'Shibuya Crossing', 'Перекрёсток Сибуя'), category: 'landmark', lat: 35.6595, lng: 139.7005, mins: 30, price: { amount: 0, currency: 'JPY' }, mapX: 0.38, mapY: 0.46 },
];

/** Known transit legs for the demo; other pairs are estimated by the optimizer. */
export type Leg = { mode: 'walk' | 'transit'; line?: string; lineColor?: string; detail?: L; minutes: number; fare: Price | null };
export const knownLegs: Record<string, Leg> = {
  'hotel>ueno': { mode: 'transit', line: 'JR Yamanote', lineColor: '#A3D977', detail: l('4 dayanacaq', '4 stops', '4 остановки'), minutes: 12, fare: { amount: 170, currency: 'JPY', approx: true } },
  'ueno>museum': { mode: 'walk', minutes: 8, fare: null },
  'museum>senso': { mode: 'transit', line: 'Ginza', lineColor: '#FBBF24', detail: l('Ueno → Asakusa', 'Ueno → Asakusa', 'Уэно → Асакуса'), minutes: 20, fare: { amount: 180, currency: 'JPY', approx: true } },
  'senso>skytree': { mode: 'walk', minutes: 20, fare: null },
};

export const demoAnswers: { match: RegExp; answer: L; sources: string[] }[] = [
  { match: /bəxşiş|tip|чаев/i,
    answer: l('Xeyr. Yaponiyada bəxşiş adət deyil — xidmət haqqı qiymətə daxildir. Masada pul qoysanız, işçi sizə qaytarmaq üçün arxanızca gələ bilər. Təşəkkürü sözlə bildirin: “Gochisōsama deshita”.',
      'No. Tipping isn’t customary in Japan — service is included in the price. If you leave money on the table, staff may run after you to return it. Say thanks instead: “Gochisōsama deshita”.',
      'Нет. Чаевые в Японии не приняты — обслуживание включено в цену. Если оставить деньги, сотрудник может догнать вас, чтобы вернуть. Скажите спасибо: «Гочисо:сама дэсита».'),
    sources: ['Japan: etiquette & tipping', 'Cultural comparison AZ → JP'] },
  { match: /sim|esim|сим/i,
    answer: l('Hava limanında (Narita/Haneda) turist SIM və eSIM satılır; pasport tələb oluna bilər. eSIM-i uçuşdan əvvəl onlayn almaq ən rahatıdır.',
      'Tourist SIMs and eSIMs are sold at the airport (Narita/Haneda); a passport may be required. Buying an eSIM online before you fly is easiest.',
      'Туристические SIM и eSIM продаются в аэропорту (Нарита/Ханэда); может потребоваться паспорт. Проще всего купить eSIM онлайн до вылета.'),
    sources: ['Japan: connectivity'] },
  { match: /metro|bilet|ticket|билет/i,
    answer: l('Ən rahatı Suica və ya PASMO kartıdır: stansiyada avtomatdan alın, nağd pulla doldurun və turniketdə toxundurun. Gediş haqqı məsafəyə görədir, adətən 180–330 JPY.',
      'The easiest option is a Suica or PASMO card: buy it at a station machine, top it up with cash and tap at the gates. Fares depend on distance, usually 180–330 JPY.',
      'Удобнее всего карта Suica или PASMO: купите в автомате на станции, пополните наличными и прикладывайте на турникете. Стоимость зависит от расстояния, обычно 180–330 JPY.'),
    sources: ['Tokyo: public transit'] },
  { match: /təcili|emergency|экстрен|polis|police/i,
    answer: l('Polis: 110. Təcili yardım və yanğın: 119. Azərbaycan səfirliyinin əlaqə nömrəsini də yadda saxlayın.',
      'Police: 110. Ambulance and fire: 119. Also save your embassy’s contact number.',
      'Полиция: 110. Скорая и пожарные: 119. Сохраните также номер посольства.'),
    sources: ['Japan: emergency numbers'] },
  { match: /kart|card|карт/i,
    answer: l('Böyük mağaza və restoranlarda kart qəbul olunur, amma kiçik yerlərdə nağd pul hələ də geniş yayılıb. Yanınızda bir az yen saxlayın.',
      'Cards work in big shops and restaurants, but cash is still common in small places. Keep some yen with you.',
      'Карты принимают в крупных магазинах и ресторанах, но в небольших местах всё ещё нужны наличные. Держите при себе немного иен.'),
    sources: ['Japan: money & payments'] },
];
