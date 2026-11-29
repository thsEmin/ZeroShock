// One main city per supported country: what the Explore, Route, Guide and Profile tabs show
// for the selected destination. Tokyo keeps its detailed demo data from ./tokyo.
// Restaurants and events are real for the cities in ./restaurants and ./events; the rest is SAMPLE data
// (approximate prices, placeholder names) until Google Places/Routes and events APIs are connected.
import type { Language } from '../i18n/strings';
import { SAMPLE_RATES_PER_USD, type Price } from './money';
import { findCountry } from './countries';
import * as tokyo from './tokyo';
import type { Attraction, Diet, EventItem, Restaurant, Tier } from './tokyo';
import { dishes } from './food';
import { eventSites } from './eventSites';
import { familiarFor, localPlaces, photoPlaceSites, restaurantPhotos } from './restaurants';
import { categoryLabels, dateLabel, realEvents } from './events';
import { eventArt, foodArt } from './art';
import { dishPhotos, eventPhotos, placePhotos } from './photos';
import { extraSpots } from './extraSpots';
import { mainCitySpots, routeAreas } from './routeSpots';
import { tierOf } from './tiers';

type L = Record<Language, string>;
const l = (az: string, en: string, ru: string): L => ({ az, en, ru });

export type City = {
  country: string;
  name: L;
  airport: string;
  center: { lat: number; lng: number };
  transit: 'metro' | 'bus';
  fareUsd: number;
  emergency: string; // main emergency number (sample: verify before relying on it)
  cuisines: L[]; // local dishes or restaurant types
  attractions: Attraction[];
};

/** Rounds to two significant digits so converted prices look like real ones (27, 1 400, 15 000). */
function nice(v: number) {
  if (v <= 0) return 0;
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / mag) * mag;
}
const local = (usd: number, currency: string, approx = true): Price => ({ amount: nice(usd * (SAMPLE_RATES_PER_USD[currency] ?? 1)), currency, approx: usd > 0 && approx });

type Cat = Attraction['category'];
type Spot = [id: string, cat: Cat, lat: number, lng: number, mins: number, usd: number, name: L, short?: L];
const spot = (...s: Spot) => s;

const toAttraction = (country: string, currency: string, [id, category, lat, lng, mins, usd, full, short]: Spot, tier: Tier): Attraction => ({
  id: `${country}-${id}`, category, lat, lng, mins, name: full, short: short ?? full, price: local(usd, currency), tier,
});

/** Must-see places first; the order inside each tier is kept. */
const sortByTier = (list: Attraction[]) => [...list].sort((a, b) => tierOfPlace(a) - tierOfPlace(b));
export const tierOfPlace = (a: Attraction): Tier => a.tier ?? 2;

/** Base sights plus the extra ones from ./extraSpots, priced in the local currency. */
const toAttractions = (country: string, spots: Spot[]): Attraction[] => {
  const currency = findCountry(country).currency;
  return sortByTier([
    ...spots.map((spot) => toAttraction(country, currency, spot, tierOf(country, spot[0], 2))),
    ...(extraSpots[country] ?? []).map((spot) => toAttraction(country, currency, spot, tierOf(country, spot[0], 3))),
    ...(mainCitySpots[country] ?? []).map(({ tier, spot }) => toAttraction(country, currency, spot, tier)),
  ]);
};


function city(
  country: string, name: L, airport: string, lat: number, lng: number, transit: City['transit'], fareUsd: number,
  emergency: string, cuisines: L[], spots: Spot[]
): City {
  return { country, name, airport, center: { lat, lng }, transit, fareUsd, emergency, cuisines, attractions: toAttractions(country, spots) };
}

const cityList: City[] = [
  city('FR', l('Paris', 'Paris', 'Париж'), 'CDG', 48.8566, 2.3522, 'metro', 2.3, '112',
    [l('Fransız bistrosu', 'French bistro', 'Французское бистро'), l('Çörəkxana və kruassan', 'Bakery & croissants', 'Пекарня и круассаны'), l('Krep', 'Crêpes', 'Блины (крепы)')], [
      spot('eiffel', 'landmark', 48.8584, 2.2945, 90, 31, l('Eyfel qülləsi', 'Eiffel Tower', 'Эйфелева башня')),
      spot('louvre', 'museum', 48.8606, 2.3376, 120, 24, l('Luvr muzeyi', 'Louvre Museum', 'Лувр'), l('Luvr', 'Louvre', 'Лувр')),
      spot('notredame', 'temple', 48.853, 2.3499, 45, 0, l('Notr-Dam kilsəsi', 'Notre-Dame', 'Собор Парижской Богоматери'), l('Notr-Dam', 'Notre-Dame', 'Нотр-Дам')),
      spot('sacrecoeur', 'temple', 48.8867, 2.3431, 45, 0, l('Sakre-Kër bazilikası', 'Sacré-Cœur', 'Базилика Сакре-Кёр'), l('Sakre-Kër', 'Sacré-Cœur', 'Сакре-Кёр')),
      spot('luxembourg', 'park', 48.8462, 2.3372, 45, 0, l('Lüksemburq bağı', 'Luxembourg Gardens', 'Люксембургский сад')),
      spot('orsay', 'museum', 48.86, 2.3266, 90, 17, l('Orse muzeyi', 'Musée d’Orsay', 'Музей Орсе')),
    ]),
  city('ES', l('Madrid', 'Madrid', 'Мадрид'), 'MAD', 40.4168, -3.7038, 'metro', 1.6, '112',
    [l('Tapas', 'Tapas', 'Тапас'), l('Paella', 'Paella', 'Паэлья'), l('Çurros', 'Churros', 'Чуррос')], [
      spot('prado', 'museum', 40.4138, -3.6921, 120, 16, l('Prado muzeyi', 'Prado Museum', 'Музей Прадо'), l('Prado', 'Prado', 'Прадо')),
      spot('palace', 'landmark', 40.418, -3.7143, 75, 15, l('Kral sarayı', 'Royal Palace', 'Королевский дворец')),
      spot('retiro', 'park', 40.4153, -3.6845, 60, 0, l('Retiro parkı', 'Retiro Park', 'Парк Ретиро')),
      spot('almudena', 'temple', 40.4155, -3.7146, 30, 0, l('Almudena kilsəsi', 'Almudena Cathedral', 'Собор Альмудена'), l('Almudena', 'Almudena', 'Альмудена')),
      spot('plazamayor', 'landmark', 40.4155, -3.7074, 30, 0, l('Plasa Mayor', 'Plaza Mayor', 'Пласа-Майор')),
      spot('reinasofia', 'museum', 40.408, -3.6946, 90, 13, l('Reyna Sofiya muzeyi', 'Reina Sofía Museum', 'Музей королевы Софии'), l('Reyna Sofiya', 'Reina Sofía', 'Королевы Софии')),
    ]),
  city('IT', l('Roma', 'Rome', 'Рим'), 'FCO', 41.9028, 12.4964, 'metro', 1.7, '112',
    [l('Pizza', 'Pizza', 'Пицца'), l('Pasta', 'Pasta', 'Паста'), l('Gelato', 'Gelato', 'Джелато')], [
      spot('colosseum', 'landmark', 41.8902, 12.4922, 90, 20, l('Kolizey', 'Colosseum', 'Колизей')),
      spot('trevi', 'landmark', 41.9009, 12.4833, 20, 0, l('Trevi fəvvarəsi', 'Trevi Fountain', 'Фонтан Треви'), l('Trevi', 'Trevi', 'Треви')),
      spot('pantheon', 'temple', 41.8986, 12.4769, 30, 5, l('Panteon', 'Pantheon', 'Пантеон')),
      spot('stpeter', 'temple', 41.9022, 12.4539, 75, 0, l('Müqəddəs Pyotr bazilikası', 'St. Peter’s Basilica', 'Собор Святого Петра'), l('Müqəddəs Pyotr', 'St. Peter’s', 'Св. Петра')),
      spot('borghese', 'park', 41.9142, 12.4923, 60, 0, l('Villa Borgeze', 'Villa Borghese', 'Вилла Боргезе')),
      spot('vatican', 'museum', 41.9065, 12.4536, 150, 22, l('Vatikan muzeyləri', 'Vatican Museums', 'Музеи Ватикана')),
    ]),
  city('TR', l('İstanbul', 'Istanbul', 'Стамбул'), 'IST', 41.0082, 28.9784, 'metro', 0.8, '112',
    [l('Dönər', 'Döner', 'Дёнер'), l('Balıq-çörək', 'Balık ekmek', 'Балык-экмек'), l('Lahmacun', 'Lahmacun', 'Лахмаджун')], [
      spot('hagiasophia', 'temple', 41.0086, 28.9802, 45, 27, l('Ayasofya', 'Hagia Sophia', 'Айя-София')),
      spot('bluemosque', 'temple', 41.0054, 28.9768, 30, 0, l('Sultanəhməd məscidi', 'Blue Mosque', 'Голубая мечеть'), l('Sultanəhməd', 'Blue Mosque', 'Голубая мечеть')),
      spot('topkapi', 'museum', 41.0115, 28.9834, 120, 55, l('Topqapı sarayı', 'Topkapı Palace', 'Дворец Топкапы'), l('Topqapı', 'Topkapı', 'Топкапы')),
      spot('bazaar', 'landmark', 41.0107, 28.9681, 60, 0, l('Qapalı çarşı', 'Grand Bazaar', 'Гранд-базар')),
      spot('galata', 'landmark', 41.0256, 28.9741, 30, 30, l('Qalata qülləsi', 'Galata Tower', 'Галатская башня'), l('Qalata', 'Galata', 'Галата')),
      spot('gulhane', 'park', 41.013, 28.981, 30, 0, l('Gülhanə parkı', 'Gülhane Park', 'Парк Гюльхане')),
    ]),
  city('GB', l('London', 'London', 'Лондон'), 'LHR', 51.5074, -0.1278, 'metro', 3.5, '999',
    [l('Fish and chips', 'Fish and chips', 'Фиш-энд-чипс'), l('Pab mətbəxi', 'Pub food', 'Паб-кухня'), l('İngilis çay süfrəsi', 'Afternoon tea', 'Английский чай')], [
      spot('britishmuseum', 'museum', 51.5194, -0.127, 120, 0, l('Britaniya muzeyi', 'British Museum', 'Британский музей')),
      spot('tower', 'landmark', 51.5081, -0.0759, 120, 44, l('London qalası', 'Tower of London', 'Лондонский Тауэр'), l('Tauer', 'Tower', 'Тауэр')),
      spot('westminster', 'temple', 51.4993, -0.1273, 60, 38, l('Vestminster abbatlığı', 'Westminster Abbey', 'Вестминстерское аббатство'), l('Vestminster', 'Westminster', 'Вестминстер')),
      spot('hydepark', 'park', 51.5073, -0.1657, 45, 0, l('Hayd-park', 'Hyde Park', 'Гайд-парк')),
      spot('eye', 'landmark', 51.5033, -0.1196, 45, 40, l('London Eye', 'London Eye', 'Лондонский глаз')),
      spot('gallery', 'museum', 51.5089, -0.1283, 90, 0, l('Milli qalereya', 'National Gallery', 'Национальная галерея')),
    ]),
  city('AZ', l('Bakı', 'Baku', 'Баку'), 'GYD', 40.3707, 49.8372, 'metro', 0.3, '112',
    [l('Plov', 'Plov', 'Плов'), l('Kabab', 'Kebab', 'Кебаб'), l('Qutab', 'Qutab', 'Кутабы')], [
      spot('icherisheher', 'landmark', 40.3664, 49.8335, 90, 0, l('İçərişəhər', 'Old City (Icherisheher)', 'Ичеришехер'), l('İçərişəhər', 'Old City', 'Ичеришехер')),
      spot('maidentower', 'landmark', 40.366, 49.8372, 30, 9, l('Qız qalası', 'Maiden Tower', 'Девичья башня')),
      spot('shirvanshah', 'museum', 40.3667, 49.8331, 45, 9, l('Şirvanşahlar sarayı', 'Palace of the Shirvanshahs', 'Дворец Ширваншахов'), l('Şirvanşahlar', 'Shirvanshahs', 'Ширваншахи')),
      spot('heydaraliyev', 'museum', 40.3959, 49.8678, 90, 10, l('Heydər Əliyev Mərkəzi', 'Heydar Aliyev Center', 'Центр Гейдара Алиева'), l('H. Əliyev Mərkəzi', 'H. Aliyev Center', 'Центр Г. Алиева')),
      spot('boulevard', 'park', 40.3686, 49.847, 60, 0, l('Dənizkənarı bulvar', 'Baku Boulevard', 'Приморский бульвар'), l('Bulvar', 'Boulevard', 'Бульвар')),
      spot('bibiheybat', 'temple', 40.3184, 49.8218, 30, 0, l('Bibiheybət məscidi', 'Bibi-Heybat Mosque', 'Мечеть Биби-Эйбат'), l('Bibiheybət', 'Bibi-Heybat', 'Биби-Эйбат')),
    ]),
  {
    country: 'JP', name: l('Tokio', 'Tokyo', 'Токио'), airport: 'NRT', center: tokyo.HOTEL, transit: 'metro', fareUsd: 1.3, emergency: '110',
    cuisines: [l('Ramen', 'Ramen', 'Рамен'), l('Suşi', 'Sushi', 'Суши'), l('İzakaya', 'Izakaya', 'Идзакая')],
    attractions: sortByTier([...tokyo.attractions.map((a) => ({ ...a, tier: tierOf('JP', a.id, 2) })), ...toAttractions('JP', [])]),
  },
  city('CN', l('Pekin', 'Beijing', 'Пекин'), 'PEK', 39.9055, 116.3976, 'metro', 0.6, '110',
    [l('Pekin ördəyi', 'Peking duck', 'Утка по-пекински'), l('Jiaozi (düşbərə)', 'Dumplings (jiaozi)', 'Пельмени цзяоцзы'), l('Hotpot', 'Hotpot', 'Хого')], [
      spot('forbidden', 'museum', 39.9163, 116.3972, 150, 8, l('Qadağan şəhər', 'Forbidden City', 'Запретный город')),
      spot('heaven', 'temple', 39.8822, 116.4066, 75, 5, l('Səma məbədi', 'Temple of Heaven', 'Храм Неба')),
      spot('summerpalace', 'park', 39.9999, 116.2755, 150, 8, l('Yay sarayı', 'Summer Palace', 'Летний дворец')),
      spot('jingshan', 'park', 39.9254, 116.3961, 45, 0.3, l('Cinşan parkı', 'Jingshan Park', 'Парк Цзиншань')),
      spot('lama', 'temple', 39.947, 116.4173, 60, 3.5, l('Lama məbədi', 'Lama Temple', 'Храм Юнхэгун')),
      spot('tiananmen', 'landmark', 39.9055, 116.3976, 30, 0, l('Tyananmen meydanı', 'Tiananmen Square', 'Площадь Тяньаньмэнь'), l('Tyananmen', 'Tiananmen', 'Тяньаньмэнь')),
    ]),
  city('TH', l('Banqkok', 'Bangkok', 'Бангкок'), 'BKK', 13.7563, 100.5018, 'metro', 1, '191',
    [l('Pad thai', 'Pad thai', 'Пад-тай'), l('Tom yum', 'Tom yum', 'Том ям'), l('Küçə yeməyi', 'Street food', 'Уличная еда')], [
      spot('grandpalace', 'landmark', 13.75, 100.4913, 120, 14, l('Böyük saray', 'Grand Palace', 'Большой дворец')),
      spot('watpho', 'temple', 13.7465, 100.4927, 60, 9, l('Vat Pho', 'Wat Pho', 'Ват Пхо')),
      spot('watarun', 'temple', 13.7437, 100.4888, 45, 6, l('Vat Arun', 'Wat Arun', 'Ват Арун')),
      spot('lumphini', 'park', 13.7314, 100.5414, 45, 0, l('Lumpini parkı', 'Lumphini Park', 'Парк Лумпини')),
      spot('chatuchak', 'landmark', 13.7999, 100.55, 90, 0, l('Çatuçak bazarı', 'Chatuchak Market', 'Рынок Чатучак'), l('Çatuçak', 'Chatuchak', 'Чатучак')),
      spot('museum', 'museum', 13.7576, 100.4925, 90, 6, l('Milli muzey', 'National Museum', 'Национальный музей')),
    ]),
  city('AE', l('Dubay', 'Dubai', 'Дубай'), 'DXB', 25.1972, 55.2744, 'metro', 1.7, '999',
    [l('Şaurma', 'Shawarma', 'Шаурма'), l('Ərəb mətbəxi', 'Arabic cuisine', 'Арабская кухня'), l('Livan mətbəxi', 'Lebanese', 'Ливанская кухня')], [
      spot('burj', 'landmark', 25.1972, 55.2744, 90, 45, l('Burc Xəlifə', 'Burj Khalifa', 'Бурдж-Халифа')),
      spot('mall', 'landmark', 25.1985, 55.2796, 90, 0, l('Dubai Mall', 'Dubai Mall', 'Dubai Mall')),
      spot('future', 'museum', 25.2192, 55.2819, 90, 40, l('Gələcək muzeyi', 'Museum of the Future', 'Музей будущего')),
      spot('jumeirah', 'temple', 25.2338, 55.2657, 60, 10, l('Cumeyra məscidi', 'Jumeirah Mosque', 'Мечеть Джумейра'), l('Cumeyra', 'Jumeirah', 'Джумейра')),
      spot('fahidi', 'landmark', 25.2635, 55.2995, 60, 0, l('Əl-Fahidi məhəlləsi', 'Al Fahidi District', 'Квартал Аль-Фахиди'), l('Əl-Fahidi', 'Al Fahidi', 'Аль-Фахиди')),
      spot('zabeel', 'park', 25.233, 55.297, 60, 1.4, l('Zabil parkı', 'Zabeel Park', 'Парк Забиль')),
    ]),
  city('EG', l('Qahirə', 'Cairo', 'Каир'), 'CAI', 30.0444, 31.2357, 'metro', 0.2, '122',
    [l('Koşari', 'Koshari', 'Кошари'), l('Ful və taamiya', 'Ful & ta’ameya', 'Фуль и таамия'), l('Şaurma', 'Shawarma', 'Шаурма')], [
      spot('pyramids', 'landmark', 29.9792, 31.1342, 150, 14, l('Giza ehramları', 'Giza Pyramids', 'Пирамиды Гизы'), l('Ehramlar', 'Pyramids', 'Пирамиды')),
      spot('egyptianmuseum', 'museum', 30.0478, 31.2336, 120, 11, l('Misir muzeyi', 'Egyptian Museum', 'Египетский музей')),
      spot('gem', 'museum', 29.9946, 31.1194, 150, 24, l('Böyük Misir muzeyi', 'Grand Egyptian Museum', 'Большой Египетский музей'), l('Böyük muzey', 'GEM', 'Большой музей')),
      spot('khalili', 'landmark', 30.0477, 31.2622, 60, 0, l('Xan əl-Xəlili bazarı', 'Khan el-Khalili', 'Хан эль-Халили'), l('Xan əl-Xəlili', 'Khan el-Khalili', 'Хан эль-Халили')),
      spot('azhar', 'temple', 30.0457, 31.2627, 30, 0, l('Əl-Əzhər məscidi', 'Al-Azhar Mosque', 'Мечеть аль-Азхар'), l('Əl-Əzhər', 'Al-Azhar', 'Аль-Азхар')),
      spot('azharpark', 'park', 30.0407, 31.265, 60, 0.6, l('Əl-Əzhər parkı', 'Al-Azhar Park', 'Парк аль-Азхар')),
    ]),
  city('MA', l('Marrakeş', 'Marrakesh', 'Марракеш'), 'RAK', 31.6295, -7.9811, 'bus', 0.8, '190',
    [l('Tajin', 'Tagine', 'Таджин'), l('Kuskus', 'Couscous', 'Кускус'), l('Nanə çayı və şirniyyat', 'Mint tea & pastries', 'Мятный чай и сладости')], [
      spot('jemaa', 'landmark', 31.6258, -7.9891, 60, 0, l('Cəmaə əl-Fna meydanı', 'Jemaa el-Fnaa', 'Площадь Джемаа-эль-Фна'), l('Cəmaə əl-Fna', 'Jemaa el-Fnaa', 'Джемаа-эль-Фна')),
      spot('koutoubia', 'temple', 31.6237, -7.9936, 20, 0, l('Kutubiyyə məscidi', 'Koutoubia Mosque', 'Мечеть Кутубия'), l('Kutubiyyə', 'Koutoubia', 'Кутубия')),
      spot('bahia', 'museum', 31.6216, -7.9831, 60, 10, l('Bahiya sarayı', 'Bahia Palace', 'Дворец Бахия')),
      spot('majorelle', 'park', 31.6417, -8.0033, 60, 17, l('Majorel bağı', 'Jardin Majorelle', 'Сад Мажорель')),
      spot('benyoussef', 'museum', 31.6318, -7.9862, 45, 5, l('Bən Yusif mədrəsəsi', 'Ben Youssef Madrasa', 'Медресе Бен Юсуф'), l('Bən Yusif', 'Ben Youssef', 'Бен Юсуф')),
      spot('saadian', 'landmark', 31.6175, -7.9887, 30, 7, l('Sədilər türbələri', 'Saadian Tombs', 'Гробницы Саадитов')),
    ]),
  city('ZA', l('Keyptaun', 'Cape Town', 'Кейптаун'), 'CPT', -33.9249, 18.4241, 'bus', 1.5, '10111',
    [l('Braai (manqal)', 'Braai', 'Браай'), l('Bobotie', 'Bobotie', 'Боботи'), l('Bunny chow', 'Bunny chow', 'Банни-чау')], [
      spot('tablemountain', 'landmark', -33.9486, 18.4026, 150, 25, l('Süfrə dağı', 'Table Mountain', 'Столовая гора')),
      spot('waterfront', 'landmark', -33.9036, 18.4207, 90, 0, l('V&A Waterfront', 'V&A Waterfront', 'V&A Waterfront')),
      spot('kirstenbosch', 'park', -33.9875, 18.4327, 120, 12, l('Kirstenboş botanika bağı', 'Kirstenbosch Garden', 'Сад Кирстенбош'), l('Kirstenboş', 'Kirstenbosch', 'Кирстенбош')),
      spot('zeitz', 'museum', -33.9083, 18.4228, 90, 14, l('Zeitz MOCAA', 'Zeitz MOCAA', 'Zeitz MOCAA')),
      spot('districtsix', 'museum', -33.9278, 18.424, 60, 6, l('Altıncı rayon muzeyi', 'District Six Museum', 'Музей Шестого района'), l('Altıncı rayon', 'District Six', 'Шестой район')),
      spot('bokaap', 'landmark', -33.9205, 18.4155, 45, 0, l('Bo-Kaap', 'Bo-Kaap', 'Бо-Каап')),
    ]),
  city('TN', l('Tunis', 'Tunis', 'Тунис'), 'TUN', 36.8008, 10.1815, 'metro', 0.3, '197',
    [l('Kuskus', 'Couscous', 'Кускус'), l('Brik', 'Brik', 'Брик'), l('Ləbləbi', 'Lablabi', 'Лаблаби')], [
      spot('medina', 'landmark', 36.799, 10.17, 90, 0, l('Tunis mədinəsi', 'Medina of Tunis', 'Медина Туниса'), l('Mədinə', 'Medina', 'Медина')),
      spot('zitouna', 'temple', 36.7975, 10.1714, 20, 0, l('Zeytunə məscidi', 'Zitouna Mosque', 'Мечеть Зитуна'), l('Zeytunə', 'Zitouna', 'Зитуна')),
      spot('bardo', 'museum', 36.8094, 10.1342, 120, 4, l('Bardo muzeyi', 'Bardo Museum', 'Музей Бардо'), l('Bardo', 'Bardo', 'Бардо')),
      spot('carthage', 'landmark', 36.8528, 10.3233, 120, 4, l('Karfagen xarabalıqları', 'Carthage ruins', 'Руины Карфагена'), l('Karfagen', 'Carthage', 'Карфаген')),
      spot('sidibousaid', 'landmark', 36.871, 10.3417, 90, 0, l('Sidi-Bu-Səid', 'Sidi Bou Said', 'Сиди-Бу-Саид')),
      spot('belvedere', 'park', 36.8236, 10.1781, 45, 0, l('Belveder parkı', 'Belvédère Park', 'Парк Бельведер')),
    ]),
  city('KE', l('Nayrobi', 'Nairobi', 'Найроби'), 'NBO', -1.2921, 36.8219, 'bus', 0.8, '999',
    [l('Nyama choma (manqal)', 'Nyama choma', 'Ньяма чома'), l('Uqali', 'Ugali', 'Угали'), l('Suahili mətbəxi', 'Swahili cuisine', 'Кухня суахили')], [
      spot('nationalpark', 'park', -1.3733, 36.8589, 240, 80, l('Nayrobi Milli Parkı', 'Nairobi National Park', 'Нац. парк Найроби'), l('Milli park', 'National Park', 'Нац. парк')),
      spot('giraffe', 'park', -1.3756, 36.7447, 60, 15, l('Zürafə mərkəzi', 'Giraffe Centre', 'Центр жирафов')),
      spot('sheldrick', 'park', -1.3741, 36.7703, 60, 15, l('Fil balalarının sığınacağı', 'Elephant Orphanage', 'Приют для слонят'), l('Fil sığınacağı', 'Elephants', 'Слонята')),
      spot('museum', 'museum', -1.2741, 36.8143, 90, 10, l('Nayrobi Milli Muzeyi', 'Nairobi National Museum', 'Национальный музей'), l('Milli muzey', 'National Museum', 'Нац. музей')),
      spot('blixen', 'museum', -1.3504, 36.7123, 60, 10, l('Karen Bliksen muzeyi', 'Karen Blixen Museum', 'Музей Карен Бликсен'), l('Karen Bliksen', 'Karen Blixen', 'Карен Бликсен')),
      spot('jamia', 'temple', -1.2833, 36.8223, 20, 0, l('Came məscidi', 'Jamia Mosque', 'Мечеть Джамия')),
    ]),
  city('US', l('Nyu-York', 'New York', 'Нью-Йорк'), 'JFK', 40.7549, -73.984, 'metro', 2.9, '911',
    [l('Burger', 'Burgers', 'Бургеры'), l('Nyu-York pizzası', 'New York pizza', 'Нью-йоркская пицца'), l('Steykhaus', 'Steakhouse', 'Стейк-хаус')], [
      spot('centralpark', 'park', 40.7829, -73.9654, 90, 0, l('Mərkəzi park', 'Central Park', 'Центральный парк')),
      spot('met', 'museum', 40.7794, -73.9632, 150, 30, l('Metropoliten muzeyi', 'The Met', 'Метрополитен-музей'), l('Metropoliten', 'The Met', 'Метрополитен')),
      spot('liberty', 'landmark', 40.6892, -74.0445, 180, 25, l('Azadlıq heykəli', 'Statue of Liberty', 'Статуя Свободы')),
      spot('timessquare', 'landmark', 40.758, -73.9855, 30, 0, l('Tayms-skver', 'Times Square', 'Таймс-сквер')),
      spot('stpatrick', 'temple', 40.7585, -73.976, 30, 0, l('Müqəddəs Patrik kilsəsi', 'St. Patrick’s Cathedral', 'Собор Св. Патрика'), l('Müqəddəs Patrik', 'St. Patrick’s', 'Св. Патрика')),
      spot('empirestate', 'landmark', 40.7484, -73.9857, 60, 44, l('Empire State Building', 'Empire State Building', 'Эмпайр-стейт-билдинг'), l('Empire State', 'Empire State', 'Эмпайр-стейт')),
    ]),
  city('CA', l('Toronto', 'Toronto', 'Торонто'), 'YYZ', 43.6532, -79.3832, 'metro', 2.4, '911',
    [l('Putin (poutine)', 'Poutine', 'Пути́н (poutine)'), l('Ağcaqayın desertləri', 'Maple desserts', 'Кленовые десерты'), l('Steykhaus', 'Steakhouse', 'Стейк-хаус')], [
      spot('cntower', 'landmark', 43.6426, -79.3871, 90, 33, l('CN Tower', 'CN Tower', 'Си-Эн Тауэр')),
      spot('rom', 'museum', 43.6677, -79.3948, 120, 17, l('Ontario Kral muzeyi', 'Royal Ontario Museum', 'Королевский музей Онтарио'), l('ROM', 'ROM', 'ROM')),
      spot('stlawrence', 'landmark', 43.6487, -79.3716, 45, 0, l('Sent-Lorens bazarı', 'St. Lawrence Market', 'Рынок Сент-Лоренс'), l('Sent-Lorens', 'St. Lawrence', 'Сент-Лоренс')),
      spot('highpark', 'park', 43.6465, -79.4637, 60, 0, l('Hay-park', 'High Park', 'Хай-парк')),
      spot('casaloma', 'landmark', 43.678, -79.4094, 90, 30, l('Kasa Loma', 'Casa Loma', 'Каса Лома')),
      spot('stmichael', 'temple', 43.655, -79.377, 20, 0, l('Müqəddəs Mikayıl kilsəsi', 'St. Michael’s Cathedral', 'Собор Св. Михаила'), l('Müqəddəs Mikayıl', 'St. Michael’s', 'Св. Михаила')),
    ]),
  city('MX', l('Mexiko', 'Mexico City', 'Мехико'), 'MEX', 19.4326, -99.1332, 'metro', 0.3, '911',
    [l('Tako', 'Tacos', 'Тако'), l('Ençilada', 'Enchiladas', 'Энчилада'), l('Mole', 'Mole', 'Моле')], [
      spot('zocalo', 'landmark', 19.4326, -99.1332, 30, 0, l('Sokalo meydanı', 'Zócalo', 'Площадь Сокало'), l('Sokalo', 'Zócalo', 'Сокало')),
      spot('cathedral', 'temple', 19.4344, -99.1332, 30, 0, l('Metropoliten kilsəsi', 'Metropolitan Cathedral', 'Кафедральный собор'), l('Kilsə', 'Cathedral', 'Собор')),
      spot('anthropology', 'museum', 19.426, -99.1863, 150, 6, l('Antropologiya muzeyi', 'Anthropology Museum', 'Музей антропологии'), l('Antropologiya', 'Anthropology', 'Антропология')),
      spot('chapultepec', 'park', 19.4204, -99.1819, 90, 0, l('Çapultepek parkı', 'Chapultepec Park', 'Парк Чапультепек')),
      spot('frida', 'museum', 19.3551, -99.1625, 60, 14, l('Frida Kalo muzeyi', 'Frida Kahlo Museum', 'Музей Фриды Кало'), l('Frida Kalo', 'Frida Kahlo', 'Фрида Кало')),
      spot('bellasartes', 'landmark', 19.4352, -99.1412, 45, 5, l('İncəsənət sarayı', 'Palacio de Bellas Artes', 'Дворец изящных искусств'), l('Bellas Artes', 'Bellas Artes', 'Беллас-Артес')),
    ]),
  city('CU', l('Havana', 'Havana', 'Гавана'), 'HAV', 23.1376, -82.3595, 'bus', 0.1, '106',
    [l('Ropa vieja', 'Ropa vieja', 'Ропа вьеха'), l('Kuba sendviçi', 'Cuban sandwich', 'Кубинский сэндвич'), l('Düyü və lobya', 'Rice & beans', 'Рис с фасолью')], [
      spot('cathedral', 'temple', 23.1418, -82.3516, 30, 0, l('Havana kilsəsi', 'Havana Cathedral', 'Собор Гаваны'), l('Kilsə', 'Cathedral', 'Собор')),
      spot('malecon', 'landmark', 23.143, -82.37, 45, 0, l('Malekon sahili', 'Malecón', 'Набережная Малекон'), l('Malekon', 'Malecón', 'Малекон')),
      spot('capitolio', 'landmark', 23.1352, -82.3597, 60, 10, l('Kapitoli', 'El Capitolio', 'Капитолий')),
      spot('revolution', 'museum', 23.1413, -82.3567, 90, 8, l('İnqilab muzeyi', 'Museum of the Revolution', 'Музей Революции'), l('İnqilab muzeyi', 'Revolution Museum', 'Музей Революции')),
      spot('plaza', 'landmark', 23.1225, -82.386, 30, 0, l('İnqilab meydanı', 'Revolution Square', 'Площадь Революции')),
      spot('parque', 'park', 23.1376, -82.3595, 20, 0, l('Mərkəzi park', 'Central Park', 'Центральный парк')),
    ]),
  city('DO', l('Santo-Dominqo', 'Santo Domingo', 'Санто-Доминго'), 'SDQ', 18.4735, -69.884, 'metro', 0.6, '911',
    [l('La bandera (düyü, lobya, ət)', 'La bandera', 'Ла бандера'), l('Manqu', 'Mangú', 'Мангу'), l('Sankoço', 'Sancocho', 'Санкочо')], [
      spot('zona', 'landmark', 18.4735, -69.884, 90, 0, l('Müstəmləkə məhəlləsi', 'Colonial Zone', 'Колониальная зона')),
      spot('cathedral', 'temple', 18.4726, -69.8839, 30, 0, l('Primada kilsəsi', 'Catedral Primada', 'Собор Примада'), l('Kilsə', 'Cathedral', 'Собор')),
      spot('alcazar', 'museum', 18.4774, -69.8828, 60, 2, l('Kolumb sarayı', 'Alcázar de Colón', 'Алькасар де Колон'), l('Alkasar', 'Alcázar', 'Алькасар')),
      spot('tresojos', 'park', 18.4833, -69.8447, 60, 2, l('Los Tres Ojos', 'Los Tres Ojos', 'Лос-Трес-Охос')),
      spot('faro', 'landmark', 18.4797, -69.8691, 45, 2, l('Kolumb mayakı', 'Columbus Lighthouse', 'Маяк Колумба')),
      spot('mirador', 'park', 18.443, -69.96, 45, 0, l('Mirador Sur parkı', 'Mirador Sur Park', 'Парк Мирадор-Сур'), l('Mirador Sur', 'Mirador Sur', 'Мирадор-Сур')),
    ]),
  city('BR', l('Rio-de-Janeyro', 'Rio de Janeiro', 'Рио-де-Жанейро'), 'GIG', -22.9068, -43.1729, 'metro', 0.9, '190',
    [l('Çurrasko', 'Churrasco', 'Чурраско'), l('Feyjoada', 'Feijoada', 'Фейжоада'), l('Pão de queijo', 'Pão de queijo', 'Пан-де-кейжу')], [
      spot('christ', 'landmark', -22.9519, -43.2105, 120, 20, l('Xilaskar İsa heykəli', 'Christ the Redeemer', 'Статуя Христа-Искупителя'), l('İsa heykəli', 'Christ', 'Христос')),
      spot('sugarloaf', 'landmark', -22.9486, -43.1566, 120, 35, l('Şəkər başı dağı', 'Sugarloaf Mountain', 'Гора Сахарная Голова'), l('Şəkər başı', 'Sugarloaf', 'Сахарная Голова')),
      spot('copacabana', 'park', -22.9711, -43.1822, 90, 0, l('Kopakabana çimərliyi', 'Copacabana Beach', 'Пляж Копакабана'), l('Kopakabana', 'Copacabana', 'Копакабана')),
      spot('selaron', 'landmark', -22.9153, -43.1789, 30, 0, l('Selaron pilləkəni', 'Selarón Steps', 'Лестница Селарона')),
      spot('amanha', 'museum', -22.8944, -43.1794, 90, 6, l('Sabahın muzeyi', 'Museum of Tomorrow', 'Музей завтрашнего дня')),
      spot('cathedral', 'temple', -22.9108, -43.1808, 30, 0, l('Metropoliten kilsəsi', 'Metropolitan Cathedral', 'Кафедральный собор'), l('Kilsə', 'Cathedral', 'Собор')),
    ]),
  city('AR', l('Buenos-Ayres', 'Buenos Aires', 'Буэнос-Айрес'), 'EZE', -34.6037, -58.3816, 'metro', 0.5, '911',
    [l('Asado', 'Asado', 'Асадо'), l('Empanada', 'Empanadas', 'Эмпанадас'), l('Dulce de leche desertləri', 'Dulce de leche desserts', 'Десерты с дульсе де лече')], [
      spot('plazamayo', 'landmark', -34.6081, -58.3725, 30, 0, l('May meydanı', 'Plaza de Mayo', 'Площадь Мая')),
      spot('cathedral', 'temple', -34.6076, -58.373, 30, 0, l('Metropoliten kilsəsi', 'Metropolitan Cathedral', 'Кафедральный собор'), l('Kilsə', 'Cathedral', 'Собор')),
      spot('recoleta', 'landmark', -34.5875, -58.3933, 60, 14, l('Rekoleta qəbiristanlığı', 'Recoleta Cemetery', 'Кладбище Реколета'), l('Rekoleta', 'Recoleta', 'Реколета')),
      spot('malba', 'museum', -34.5771, -58.4039, 90, 10, l('MALBA muzeyi', 'MALBA', 'Музей MALBA'), l('MALBA', 'MALBA', 'MALBA')),
      spot('caminito', 'landmark', -34.6393, -58.3628, 60, 0, l('Kaminito (La Boka)', 'Caminito', 'Каминито')),
      spot('palermo', 'park', -34.5723, -58.415, 60, 0, l('Palermo parkları', 'Palermo Woods', 'Парки Палермо')),
    ]),
  city('PE', l('Lima', 'Lima', 'Лима'), 'LIM', -12.0464, -77.0428, 'bus', 0.6, '105',
    [l('Seviçe', 'Ceviche', 'Севиче'), l('Lomo saltado', 'Lomo saltado', 'Ломо сальтадо'), l('Antikuço', 'Anticuchos', 'Антикучос')], [
      spot('plaza', 'landmark', -12.0453, -77.0311, 30, 0, l('Baş meydan', 'Plaza Mayor', 'Пласа-Майор')),
      spot('sanfrancisco', 'temple', -12.0458, -77.0273, 60, 5, l('San-Fransisko monastırı', 'San Francisco Monastery', 'Монастырь Сан-Франциско'), l('San-Fransisko', 'San Francisco', 'Сан-Франциско')),
      spot('larco', 'museum', -12.0726, -77.0707, 90, 11, l('Larko muzeyi', 'Larco Museum', 'Музей Ларко')),
      spot('pucllana', 'landmark', -12.1108, -77.0337, 60, 4, l('Huaka Puklyana', 'Huaca Pucllana', 'Уака Пукльяна')),
      spot('amor', 'park', -12.1255, -77.037, 30, 0, l('Sevgi parkı', 'Love Park', 'Парк Любви')),
      spot('barranco', 'landmark', -12.149, -77.022, 60, 0, l('Barranko', 'Barranco', 'Барранко')),
    ]),
  city('CO', l('Boqota', 'Bogotá', 'Богота'), 'BOG', 4.5981, -74.0758, 'bus', 0.9, '123',
    [l('Bandeja paisa', 'Bandeja paisa', 'Бандеха пайса'), l('Arepa', 'Arepas', 'Арепы'), l('Ahiako şorbası', 'Ajiaco', 'Ахиако')], [
      spot('gold', 'museum', 4.6019, -74.0721, 90, 1.5, l('Qızıl muzeyi', 'Gold Museum', 'Музей золота')),
      spot('monserrate', 'landmark', 4.6058, -74.0559, 120, 6, l('Monserrate dağı', 'Monserrate', 'Гора Монсеррате'), l('Monserrate', 'Monserrate', 'Монсеррате')),
      spot('bolivar', 'landmark', 4.5981, -74.076, 30, 0, l('Bolivar meydanı', 'Plaza de Bolívar', 'Площадь Боливара')),
      spot('cathedral', 'temple', 4.5978, -74.0753, 20, 0, l('Baş kilsə', 'Primary Cathedral', 'Кафедральный собор'), l('Kilsə', 'Cathedral', 'Собор')),
      spot('botero', 'museum', 4.5967, -74.073, 60, 0, l('Botero muzeyi', 'Botero Museum', 'Музей Ботеро')),
      spot('simonbolivar', 'park', 4.6584, -74.0939, 60, 0, l('Simon Bolivar parkı', 'Simón Bolívar Park', 'Парк Симона Боливара'), l('S. Bolivar parkı', 'Bolívar Park', 'Парк Боливара')),
    ]),
  city('CL', l('Santyaqo', 'Santiago', 'Сантьяго'), 'SCL', -33.4378, -70.6505, 'metro', 0.9, '133',
    [l('Empanada', 'Empanadas', 'Эмпанадас'), l('Pastel de choclo', 'Pastel de choclo', 'Пастель де чокло'), l('Dəniz məhsulları', 'Seafood', 'Морепродукты')], [
      spot('plaza', 'landmark', -33.4378, -70.6505, 30, 0, l('Silah meydanı', 'Plaza de Armas', 'Пласа-де-Армас')),
      spot('cathedral', 'temple', -33.4373, -70.6515, 20, 0, l('Metropoliten kilsəsi', 'Metropolitan Cathedral', 'Кафедральный собор'), l('Kilsə', 'Cathedral', 'Собор')),
      spot('sancristobal', 'park', -33.4253, -70.6331, 120, 3, l('San-Kristobal təpəsi', 'San Cristóbal Hill', 'Холм Сан-Кристобаль'), l('San-Kristobal', 'San Cristóbal', 'Сан-Кристобаль')),
      spot('moneda', 'landmark', -33.4429, -70.6539, 30, 0, l('La Moneda sarayı', 'La Moneda Palace', 'Дворец Ла-Монеда'), l('La Moneda', 'La Moneda', 'Ла-Монеда')),
      spot('memoria', 'museum', -33.4398, -70.6797, 90, 0, l('Yaddaş muzeyi', 'Museum of Memory', 'Музей памяти')),
      spot('santalucia', 'park', -33.4404, -70.644, 45, 0, l('Santa-Lusiya təpəsi', 'Santa Lucía Hill', 'Холм Санта-Лусия'), l('Santa-Lusiya', 'Santa Lucía', 'Санта-Лусия')),
    ]),
  city('AU', l('Sidney', 'Sydney', 'Сидней'), 'SYD', -33.8688, 151.2093, 'metro', 3, '000',
    [l('Barbekü', 'Barbecue', 'Барбекю'), l('Ət piroqu', 'Meat pie', 'Мясной пирог'), l('Səhər yeməyi kafesi', 'Brunch café', 'Бранч-кафе')], [
      spot('opera', 'landmark', -33.8568, 151.2153, 60, 30, l('Sidney Opera Teatrı', 'Sydney Opera House', 'Сиднейский оперный театр'), l('Opera Teatrı', 'Opera House', 'Оперный театр')),
      spot('bridge', 'landmark', -33.8523, 151.2108, 45, 0, l('Harbor körpüsü', 'Harbour Bridge', 'Харбор-Бридж')),
      spot('botanic', 'park', -33.8642, 151.2166, 60, 0, l('Kral botanika bağı', 'Royal Botanic Garden', 'Королевский ботанический сад'), l('Botanika bağı', 'Botanic Garden', 'Ботанический сад')),
      spot('bondi', 'park', -33.8915, 151.2767, 120, 0, l('Bondi çimərliyi', 'Bondi Beach', 'Пляж Бонди')),
      spot('artgallery', 'museum', -33.8688, 151.2173, 90, 0, l('NSW İncəsənət qalereyası', 'Art Gallery of NSW', 'Художественная галерея'), l('Qalereya', 'Art Gallery', 'Галерея')),
      spot('stmary', 'temple', -33.8711, 151.2132, 20, 0, l('Müqəddəs Məryəm kilsəsi', 'St Mary’s Cathedral', 'Собор Св. Марии'), l('Müqəddəs Məryəm', 'St Mary’s', 'Св. Марии')),
    ]),
  city('NZ', l('Oklend', 'Auckland', 'Окленд'), 'AKL', -36.8485, 174.7633, 'bus', 2.4, '111',
    [l('Hangi', 'Hāngī', 'Ханги'), l('Fish and chips', 'Fish and chips', 'Фиш-энд-чипс'), l('Quzu əti', 'Lamb dishes', 'Блюда из баранины')], [
      spot('skytower', 'landmark', -36.8484, 174.7622, 45, 22, l('Sky Tower', 'Sky Tower', 'Скай-Тауэр')),
      spot('museum', 'museum', -36.8604, 174.7778, 120, 17, l('Oklend muzeyi', 'Auckland Museum', 'Оклендский музей')),
      spot('domain', 'park', -36.859, 174.7765, 45, 0, l('Oklend Domeyn parkı', 'Auckland Domain', 'Парк Окленд-Домейн'), l('Domeyn', 'Domain', 'Домейн')),
      spot('eden', 'park', -36.8766, 174.7643, 60, 0, l('Eden dağı', 'Mount Eden', 'Гора Иден')),
      spot('viaduct', 'landmark', -36.844, 174.7586, 45, 0, l('Viaduk limanı', 'Viaduct Harbour', 'Гавань Виадук')),
      spot('cathedral', 'temple', -36.8626, 174.7795, 20, 0, l('Müqəddəs Üçlük kilsəsi', 'Holy Trinity Cathedral', 'Собор Святой Троицы'), l('Kilsə', 'Cathedral', 'Собор')),
    ]),
  city('FJ', l('Suva', 'Suva', 'Сува'), 'SUV', -18.1416, 178.4419, 'bus', 1, '911',
    [l('Kokoda', 'Kokoda', 'Кокода'), l('Lovo', 'Lovo', 'Лово'), l('Fici karrisi', 'Fiji curry', 'Фиджийское карри')], [
      spot('museum', 'museum', -18.1499, 178.425, 60, 4, l('Fici muzeyi', 'Fiji Museum', 'Музей Фиджи')),
      spot('thurston', 'park', -18.15, 178.4253, 30, 0, l('Terston bağları', 'Thurston Gardens', 'Сады Терстона')),
      spot('cathedral', 'temple', -18.1398, 178.4247, 20, 0, l('Müqəddəs Ürək kilsəsi', 'Sacred Heart Cathedral', 'Собор Святого Сердца'), l('Kilsə', 'Cathedral', 'Собор')),
      spot('market', 'landmark', -18.135, 178.4255, 45, 0, l('Suva bazarı', 'Suva Market', 'Рынок Сувы')),
      spot('colo', 'park', -18.0567, 178.452, 120, 7, l('Kolo-i-Suva meşə parkı', 'Colo-i-Suva Forest Park', 'Лесной парк Коло-и-Сува'), l('Kolo-i-Suva', 'Colo-i-Suva', 'Коло-и-Сува')),
      spot('government', 'landmark', -18.144, 178.425, 20, 0, l('Hökumət binaları', 'Government Buildings', 'Правительственные здания')),
    ]),
  city('PG', l('Port-Morsbi', 'Port Moresby', 'Порт-Морсби'), 'POM', -9.4438, 147.1803, 'bus', 0.5, '112',
    [l('Mumu', 'Mumu', 'Муму'), l('Saqo', 'Sago', 'Саго'), l('Dəniz məhsulları', 'Seafood', 'Морепродукты')], [
      spot('museum', 'museum', -9.4316, 147.1878, 90, 0, l('Milli muzey', 'National Museum', 'Национальный музей')),
      spot('parliament', 'landmark', -9.4318, 147.1865, 45, 0, l('Parlament binası', 'Parliament House', 'Здание парламента')),
      spot('naturepark', 'park', -9.4133, 147.1985, 90, 10, l('Təbiət parkı', 'Nature Park', 'Природный парк')),
      spot('ela', 'park', -9.4847, 147.158, 45, 0, l('Ela çimərliyi', 'Ela Beach', 'Пляж Эла')),
      spot('cathedral', 'temple', -9.478, 147.153, 20, 0, l('Müqəddəs Məryəm kilsəsi', 'St Mary’s Cathedral', 'Собор Св. Марии'), l('Kilsə', 'Cathedral', 'Собор')),
      spot('paga', 'landmark', -9.486, 147.15, 45, 0, l('Paqa təpəsi', 'Paga Hill', 'Холм Пага')),
    ]),
  city('WS', l('Apia', 'Apia', 'Апиа'), 'APW', -13.8333, -171.7667, 'bus', 1, '911',
    [l('Umu', 'Umu', 'Уму'), l('Oka', 'Oka', 'Ока'), l('Palusami', 'Palusami', 'Палусами')], [
      spot('stevenson', 'museum', -13.859, -171.769, 60, 8, l('Stivenson muzeyi', 'R. L. Stevenson Museum', 'Музей Стивенсона')),
      spot('cathedral', 'temple', -13.8315, -171.7625, 20, 0, l('Apia kilsəsi', 'Immaculate Conception Cathedral', 'Собор Непорочного зачатия'), l('Kilsə', 'Cathedral', 'Собор')),
      spot('palolo', 'park', -13.8227, -171.7553, 90, 2, l('Palolo Dip qoruğu', 'Palolo Deep Reserve', 'Заповедник Палоло-Дип'), l('Palolo Dip', 'Palolo Deep', 'Палоло-Дип')),
      spot('market', 'landmark', -13.835, -171.767, 45, 0, l('Apia bazarı', 'Apia Market', 'Рынок Апиа')),
      spot('village', 'landmark', -13.8325, -171.7685, 90, 0, l('Samoa mədəniyyət kəndi', 'Samoa Cultural Village', 'Культурная деревня'), l('Mədəniyyət kəndi', 'Cultural Village', 'Культурная деревня')),
      spot('piula', 'park', -13.9367, -171.59, 90, 2, l('Piula mağara hovuzu', 'Piula Cave Pool', 'Пещерный бассейн Пиула'), l('Piula', 'Piula', 'Пиула')),
    ]),
];

const byCountry = new Map(cityList.map((c) => [c.country, c]));
export const findCity = (country: string): City => byCountry.get(country) ?? byCountry.get('JP')!;

const routeCities = new Map<string, City[]>(cityList.map((main) => [main.country, [
  main,
  ...(routeAreas[main.country] ?? []).map((a): City => ({
    ...main, name: a.name, center: a.center, transit: a.transit, fareUsd: a.fareUsd,
    attractions: sortByTier(a.spots.map(({ tier, spot }) => toAttraction(main.country, findCountry(main.country).currency, spot, tier))),
  })),
]]));
/** Cities a day route can be built in: the main city first, then the country's other popular ones. */
export const citiesFor = (country: string): City[] => routeCities.get(country) ?? [findCity(country)];

/** Every attraction in every city, for looking up saved routes. */
export const allAttractions = cityList.flatMap((c) => citiesFor(c.country).flatMap((x) => x.attractions));

const cityOfAttraction = new Map(cityList.flatMap((c) => citiesFor(c.country)).flatMap((c) => c.attractions.map((a) => [a.id, c] as const)));
/** City an attraction belongs to (Tokyo ids have no country prefix). */
export const cityForAttraction = (id: string) => cityOfAttraction.get(id) ?? findCity(/^([A-Z]{2})-/.exec(id)?.[1] ?? 'JP');

// ---- restaurants: "familiar" = the traveller's home cuisine, "local" = the destination's
const familiarShape: { diets: Diet[]; usd: [number, number]; m: number; rating: number; reviews: number; open: boolean; top?: boolean }[] = [
  { diets: ['halal'], usd: [10, 17], m: 350, rating: 4.6, reviews: 1240, open: true, top: true },
  { diets: ['vegetarian'], usd: [13, 23], m: 800, rating: 4.5, reviews: 410, open: true },
  { diets: ['halal', 'vegetarian', 'gluten_free'], usd: [12, 20], m: 1200, rating: 4.4, reviews: 286, open: false },
];
const localShape: typeof familiarShape = [
  { diets: [], usd: [7, 10], m: 200, rating: 4.7, reviews: 2030, open: true, top: true },
  { diets: ['gluten_free'], usd: [17, 27], m: 650, rating: 4.5, reviews: 870, open: true },
  { diets: ['vegetarian', 'vegan'], usd: [13, 20], m: 1300, rating: 4.4, reviews: 354, open: true },
];

// Sample listing details for dish-based lists, cycled by position (distance, rating, opening).
const listing = (i: number) => ({
  distanceM: [200, 350, 500, 650, 800, 950, 1100, 1300, 1500, 1800][i % 10],
  rating: [4.7, 4.6, 4.5, 4.6, 4.4, 4.5, 4.3, 4.4, 4.2, 4.5][i % 10],
  reviews: [2030, 1240, 870, 1115, 410, 692, 286, 354, 198, 520][i % 10],
  openNow: i % 4 !== 3,
  top: i === 0 || undefined,
});

export function restaurantsFor(home: string, dest: string, lang: Language): Restaurant[] {
  const destCity = findCity(dest);
  const currency = findCountry(dest).currency;
  const idFor = (mode: Restaurant['mode'], i: number) => `${dest}:${mode === 'familiar' ? home : dest}:${mode}${i}`;
  const make = (mode: Restaurant['mode'], kinds: L[], shape: typeof familiarShape, offset: number): Restaurant[] =>
    kinds.slice(0, shape.length).map((kind, i) => {
      const s = shape[i];
      return {
        id: idFor(mode, i), mode, name: `[Restoran ${offset + i + 1}]`, kind, distanceM: s.m,
        rating: s.rating, reviews: s.reviews, diets: s.diets, openNow: s.open, top: s.top,
        price: { ...local(s.usd[0], currency), max: local(s.usd[1], currency).amount }, photo: foodArt(kind.en),
      };
    });
  const fromDishes = (mode: Restaurant['mode'], country: string, count: number, offset: number): Restaurant[] =>
    dishes[country].slice(0, count).map((dish, i) => {
      const base = {
        id: idFor(mode, i), mode, kind: dish.name, about: dish.about, diets: dish.diets,
        price: { ...local(dish.usd[0], currency), max: local(dish.usd[1], currency).amount },
        photo: dishPhotos[`${country}-${i}`] ?? foodArt(dish.name.en),
      };
      // Real places: no sample ratings or distances. The price is the usual one for the dish.
      const places = mode === 'local' ? localPlaces[country] : undefined;
      if (places) return places[i] ? { ...base, ...places[i], photo: restaurantPhotos[`${country}:${places[i].name}`] ?? base.photo } :{ ...base, name: dish.name[lang], kind: l('Yerli yemək', 'Local dish', 'Местное блюдо') };
      return { ...base, name: `[Restoran ${offset + i + 1}]`, ...listing(i) };
    });
  // Places from the photo folder: only the name and photo are known, so nothing else is shown.
  const places: Restaurant[] = (placePhotos[dest] ?? []).map((p, i): Restaurant => ({
    id: `${dest}:${dest}:place${i}`, mode: 'local', name: p.name ?? '[Restoran]', kind: l('Restoran', 'Restaurant', 'Ресторан'), diets: [], photo: p.photo,
    website: p.name ? photoPlaceSites[`${dest}:${p.name}`] : undefined,
  })).filter((r) => !(localPlaces[dest] && r.name === '[Restoran]')); // photos of unidentified places are skipped next to real ones
  // Real restaurants with the traveller's home cuisine, where they are known.
  const real: Restaurant[] = familiarFor(home, dest).map((r, i) => ({
    id: `${dest}:${home}:familiarReal${i}`, mode: 'familiar', name: r.name, area: r.area, kind: r.kind, diets: r.diets, website: r.website,
    photo: r.photo ?? foodArt(r.kind.en),
  }));
  const familiar = real.length ? real
    : dishes[home] ? fromDishes('familiar', home, 5, 0) : make('familiar', findCity(home).cuisines, familiarShape, 0);
  const localList = dishes[dest] ? fromDishes('local', dest, dishes[dest].length, familiar.length) : make('local', destCity.cuisines, localShape, familiar.length);
  return [...familiar, ...places, ...localList];
}

/** Finds a saved restaurant by id, whichever trip it was saved on. */
export function findRestaurant(id: string, lang: Language): Restaurant | undefined {
  // Older profiles have these two placeholders saved by default.
  if (id === 'r1') return findRestaurant('JP:AZ:familiarReal0', lang);
  if (id === 'r5') return findRestaurant('JP:JP:local0', lang);
  const tokyoHit = tokyo.restaurants.find((r) => r.id === id);
  if (tokyoHit) return { ...tokyoHit, photo: foodArt(tokyoHit.kind.en) };
  const [dest, other] = id.split(':');
  if (!dest || !other) return undefined;
  return restaurantsFor(id.includes(':familiar') ? other : 'AZ', dest, lang).find((r) => r.id === id);
}

// ---- events: real annual events for the main destinations; other cities get marked placeholders
export function eventsFor(dest: string): EventItem[] {
  const currency = findCountry(dest).currency;
  const real = realEvents[dest];
  if (real) {
    const items: EventItem[] = real.map((ev) => ({
      id: ev.id, start: ev.start, end: ev.end, date: dateLabel(ev), title: ev.title, category: categoryLabels[ev.category], website: eventSites[ev.id],
      price: ev.usd < 0 ? undefined : ev.usd > 0 ? local(ev.usd, currency) : { amount: 0, currency },
      photo: eventPhotos[ev.id] ?? eventArt[ev.category],
    }));
    // Tokyo's hand-written real events (the placeholders among them are dropped).
    const extra = dest === 'JP' ? tokyo.events.filter((ev) => !ev.title.en.startsWith('[')).map((ev) => ({ ...ev, website: eventSites[ev.id], photo: eventArt[ev.id === 'e3' ? 'city' : 'festival'] })) : [];
    return [...extra, ...items].sort((x, y) => x.start.localeCompare(y.start));
  }
  return [
    { id: `${dest}-e1`, photo: eventArt.concert, start: '2026-12-16', end: '2026-12-16', date: l('16 DEK', '16 DEC', '16 ДЕК'), title: l('[Tədbir adı] · konsert', '[Event name] · concert', '[Название] · концерт'), category: l('Konsert', 'Concert', 'Концерт'), price: local(45, currency) },
    { id: `${dest}-e2`, photo: eventArt.festival, start: '2026-12-17', end: '2026-12-19', date: l('17–19 DEK', '17–19 DEC', '17–19 ДЕК'), title: l('[Tədbir adı] · festival', '[Event name] · festival', '[Название] · фестиваль'), category: l('Festival', 'Festival', 'Фестиваль'), price: { amount: 0, currency } },
    { id: `${dest}-e3`, photo: eventArt.exhibition, start: '2026-12-18', end: '2027-01-10', date: l('DEK – YAN', 'DEC – JAN', 'ДЕК – ЯНВ'), title: l('[Tədbir adı] · sərgi', '[Event name] · exhibition', '[Название] · выставка'), category: l('Sərgi', 'Exhibition', 'Выставка'), price: local(12, currency) },
    { id: `${dest}-e4`, photo: eventArt.holiday, start: '2026-12-31', end: '2027-01-01', date: l('31 DEK', '31 DEC', '31 ДЕК'), title: l('[Tədbir adı] · Yeni il axşamı', '[Event name] · New Year’s Eve', '[Название] · Новогодняя ночь'), category: l('Bayram', 'Holiday', 'Праздник'), price: local(30, currency) },
  ];
}

export function findEvent(id: string): EventItem | undefined {
  return eventsFor(id.includes('-') ? id.split('-')[0] : 'JP').find((e) => e.id === id);
}

/** Flat local transit fare for the optimizer's estimated legs. */
export const transitFare = (c: City): Price => local(c.fareUsd, findCountry(c.country).currency);
