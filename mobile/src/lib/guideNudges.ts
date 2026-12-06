// Rule-based tips the floating guide shows in a speech bubble above its head.
//
// How a tip is chosen:
//  1. guideActivity.ts notices a moment (see `Trigger`): the person sat still, scrolled a lot
//     without tapping, jumped between tabs, or came back to the app.
//  2. Every rule that fits that moment, the current screen and the person's trip is a candidate.
//     A rule is skipped while its cooldown runs (some tips are shown only once, ever).
//  3. The highest-priority candidates win; among the top few one is picked at random so the guide
//     doesn't repeat itself.
// Tapping the bubble asks the AI guide a ready question, opens a screen, or opens the chat.
import { pick, type Language } from '../i18n';
import { findCity } from '../data/cities';
import { findCountry } from '../data/countries';
import { dateLabel, realEvents, type RealEvent } from '../data/events';
import type { Diet } from '../data/tokyo';
import type { Saved, TravelerType } from '../state/useAppStore';

type L = Record<Language, string>;

export type Trigger =
  | 'idle' //      no taps for a while on this screen
  | 'aimless' //   lots of scrolling, no taps
  | 'hopping' //   4+ screen changes in a short time
  | 'return'; //   back in the app after a few hours away

export type Screen =
  | 'home' | 'culture' | 'explore' | 'route' | 'community' | 'profile'
  | 'saved' | 'discover' | 'badges' | 'passport' | 'other';

export type NudgeAction =
  | { type: 'ask'; prompt: string } // open the AI guide and send this question
  | { type: 'open' } //               open the AI guide (or the route helper on Route)
  | { type: 'go'; href: string }; //  open a screen

export type Nudge = { key: string; text: string; cta: string; action: NudgeAction };

export type NudgeContext = {
  trigger: Trigger;
  screen: Screen;
  /** Explore section from the link, when known: food | events | clothing | music. */
  exploreTab?: string;
  now: Date;
  lang: Language;
  homeIso2: string;
  destIso2: string;
  trip: { start: string; end: string };
  travelerType: TravelerType;
  diets: Diet[];
  interests: string[];
  saved: Saved;
  /** Times the AI guide was opened, ever. */
  guideOpens: number;
  /** Minutes since the app was opened. */
  sessionMinutes: number;
  seen: Record<string, number>;
};

const HOUR = 60 * 60 * 1000;
const ONCE = Infinity;

type Vars = Record<string, string | number>;
type Match = { vars?: Vars; key?: string; action?: NudgeAction };

type Rule = {
  id: string;
  triggers: Trigger[];
  /** Screens this tip belongs on; all screens when left out. */
  screens?: Screen[];
  priority: number;
  /** Hours before the same tip may show again (ONCE = never again). */
  cooldownH: number;
  /** Returns how to fill the text, or null when the tip doesn't fit right now. */
  when?: (c: NudgeContext, fresh: (key: string) => boolean) => Match | null;
  text: L;
  cta: L;
  action: (c: NudgeContext, vars: Vars) => NudgeAction;
};

// ---------- helpers

const dayMs = 24 * HOUR;
function isoToLocal(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
/** Whole days from today to the given ISO date (negative = in the past). */
function daysUntil(iso: string, now: Date) {
  return Math.round((isoToLocal(iso).getTime() - startOfDay(now).getTime()) / dayMs);
}
const isoOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Trip phase relative to today. */
function tripPhase(c: NudgeContext) {
  const toStart = daysUntil(c.trip.start, c.now);
  const toEnd = daysUntil(c.trip.end, c.now);
  if (toStart > 0) return { phase: 'before' as const, toStart, toEnd };
  if (toEnd >= 0) return { phase: 'during' as const, toStart, toEnd };
  return { phase: 'after' as const, toStart, toEnd };
}

const goodEventKinds = new Set<RealEvent['category']>(['festival', 'concert', 'holiday', 'food', 'market', 'city', 'film', 'exhibition', 'sport']);
/** Events with real dates (no "all year" or "date to be confirmed" ones). */
function datedEvents(dest: string) {
  return (realEvents[dest] ?? []).filter(
    (ev) => !ev.start.startsWith('9999') && !(ev.start === '2026-11-01' && ev.end === '2027-11-30') && goodEventKinds.has(ev.category)
  );
}

const dietNames: Record<Diet, L> = {
  halal: { az: 'halal', en: 'halal', ru: 'халяльную' },
  vegetarian: { az: 'vegetarian', en: 'vegetarian', ru: 'вегетарианскую' },
  vegan: { az: 'vegan', en: 'vegan', ru: 'веганскую' },
  gluten_free: { az: 'glutensiz', en: 'gluten-free', ru: 'безглютеновую' },
};

const monthNames: Record<Language, string[]> = {
  az: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ru: ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'],
};

// ---------- call-to-action labels

const CTA = {
  ask: { az: 'Soruş', en: 'Ask', ru: 'Спросить' },
  show: { az: 'Göstər', en: 'Show me', ru: 'Показать' },
  chat: { az: 'Yaz', en: 'Chat', ru: 'Написать' },
  yes: { az: 'Hə, kömək et', en: 'Yes, help me', ru: 'Да, помоги' },
  plan: { az: 'Plan qur', en: 'Plan it', ru: 'Составить' },
  open: { az: 'Aç', en: 'Open', ru: 'Открыть' },
} satisfies Record<string, L>;

const ask = (prompt: L) => (c: NudgeContext, v: Vars): NudgeAction => ({ type: 'ask', prompt: fill(pick(prompt, c.lang), v) });
const go = (href: string) => (): NudgeAction => ({ type: 'go', href });
const open = (): NudgeAction => ({ type: 'open' });

function fill(text: string, vars: Vars) {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

// Azerbaijani place-name endings follow the last vowel: Bakıda / Parisdə, Bakıya / Parisə.
const BACK_VOWELS = 'aıouAIOU';
const FRONT_VOWELS = 'eəiöüEƏİÖÜ';
function azEnding(word: string, back: string, front: string, afterVowel = '') {
  const letters = [...word];
  const last = [...letters].reverse().find((ch) => BACK_VOWELS.includes(ch) || FRONT_VOWELS.includes(ch));
  const isBack = last ? BACK_VOWELS.includes(last) : false;
  const endsInVowel = BACK_VOWELS.includes(letters[letters.length - 1]) || FRONT_VOWELS.includes(letters[letters.length - 1]);
  return word + (endsInVowel ? afterVowel : '') + (isBack ? back : front);
}
const azIn = (w: string) => azEnding(w, 'da', 'də'); //        Tokioda
const azTo = (w: string) => azEnding(w, 'a', 'ə', 'y'); //     Tokioya
const azFrom = (w: string) => azEnding(w, 'dan', 'dən'); //    Tokiodan

/** Names every tip can use: {city}, {country}, and the Azerbaijani forms {cityLoc}, {cityDat}… */
function baseVars(c: NudgeContext): Vars {
  const city = pick(findCity(c.destIso2).name, c.lang);
  const country = pick(findCountry(c.destIso2).name, c.lang);
  return {
    city,
    country,
    cityLoc: azIn(city),
    cityDat: azTo(city),
    cityAbl: azFrom(city),
    countryLoc: azIn(country),
    countryDat: azTo(country),
  };
}

// ---------- the scenarios

const rules: Rule[] = [
  // ===== Behaviour moments (these win whenever their moment happens)
  {
    id: 'hopping',
    triggers: ['hopping'],
    priority: 100,
    cooldownH: 2,
    text: {
      az: 'Nəsə axtarırsınız? Deyin, birbaşa ora aparım.',
      en: 'Looking for something? Tell me and I’ll take you there.',
      ru: 'Что-то ищете? Скажите — подскажу, где это.',
    },
    cta: CTA.chat,
    action: open,
  },
  {
    id: 'aimless',
    triggers: ['aimless'],
    priority: 100,
    cooldownH: 2,
    text: {
      az: 'Tapa bilmirsiniz? Nə lazımdırsa yazın, saniyələr içində tapım.',
      en: 'Can’t find it? Tell me what you need — I’ll find it in seconds.',
      ru: 'Не можете найти? Напишите, что нужно, — найду за секунды.',
    },
    cta: CTA.chat,
    action: open,
  },
  {
    id: 'welcome-back',
    triggers: ['return'],
    priority: 100,
    cooldownH: 6,
    when: (c) => ({ vars: { city: pick(findCity(c.destIso2).name, c.lang) } }),
    text: {
      az: 'Yenidən xoş gəldiniz! {city} səfəri ilə bağlı sualınız var?',
      en: 'Welcome back! Any questions about your {city} trip?',
      ru: 'С возвращением! Есть вопросы о поездке в {city}?',
    },
    cta: CTA.chat,
    action: open,
  },

  // ===== Trip timeline
  {
    id: 'trip-far',
    triggers: ['idle'],
    screens: ['home', 'profile'],
    priority: 70,
    cooldownH: 7 * 24,
    when: (c) => {
      const t = tripPhase(c);
      return t.phase === 'before' && t.toStart > 30 ? { vars: { days: t.toStart, country: pick(findCountry(c.destIso2).name, c.lang) } } : null;
    },
    text: {
      az: 'Səfərə {days} gün qalıb. Viza və hava barədə indidən bilmək istəyirsiniz?',
      en: '{days} days to go. Want the visa and weather basics now?',
      ru: 'До поездки {days} дн. Рассказать про визу и погоду заранее?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{country} üçün viza tələbləri və səfər tarixlərimdə hava necə olur?',
      en: 'What are the visa requirements for {country}, and what is the weather like during my trip dates?',
      ru: 'Какие визовые требования для страны {country} и какая погода в даты моей поездки?',
    }),
  },
  {
    id: 'trip-week',
    triggers: ['idle'],
    screens: ['home', 'profile', 'route'],
    priority: 85,
    cooldownH: 48,
    when: (c) => {
      const t = tripPhase(c);
      if (t.phase !== 'before' || t.toStart < 2 || t.toStart > 7) return null;
      return { vars: { days: t.toStart, city: pick(findCity(c.destIso2).name, c.lang), month: monthNames[c.lang][isoToLocal(c.trip.start).getMonth()] } };
    },
    text: {
      az: '{city} səfərinə {days} gün qaldı! Qısa çanta checklist-i hazırlayım?',
      en: '{days} days until {city}! Want a quick packing checklist?',
      ru: 'До поездки в {city} осталось {days} дн.! Составить чек-лист вещей?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{month} ayında {city} səfəri üçün qısa çanta checklist-i hazırla.',
      en: 'Make me a short packing checklist for {city} in {month}.',
      ru: 'Составь короткий список вещей для поездки в {city} в {month}.',
    }),
  },
  {
    id: 'trip-sim',
    triggers: ['idle'],
    screens: ['home', 'explore', 'culture'],
    priority: 75,
    cooldownH: ONCE,
    when: (c) => {
      const t = tripPhase(c);
      return t.phase === 'before' && t.toStart <= 14 ? { vars: { country: pick(findCountry(c.destIso2).name, c.lang) } } : null;
    },
    text: {
      az: 'Gələn kimi internet lazım olacaq. {country} üçün ən sərfəli SIM və ya eSIM-i deyim?',
      en: 'You’ll want internet on arrival. Shall I find the best-value SIM or eSIM for {country}?',
      ru: 'Интернет нужен сразу по прилёту. Подсказать выгодную SIM или eSIM для страны {country}?',
    },
    cta: CTA.ask,
    action: ask({
      az: '{country} üçün ən sərfəli SIM və ya eSIM hansıdır və haradan alım?',
      en: 'What is the best-value SIM or eSIM for {country}, and where do I get it?',
      ru: 'Какая SIM или eSIM самая выгодная для страны {country} и где её купить?',
    }),
  },
  {
    id: 'trip-tomorrow',
    triggers: ['idle', 'return'],
    priority: 95,
    cooldownH: 20,
    when: (c) => (tripPhase(c).toStart === 1 ? { vars: { city: pick(findCity(c.destIso2).name, c.lang) } } : null),
    text: {
      az: 'Sabah yola düşürsünüz! İlk gün üçün qısa plan verim: SIM, nəqliyyat, pul?',
      en: 'You fly tomorrow! Want a first-day plan: SIM, transport, money?',
      ru: 'Завтра в путь! Дать план на первый день: SIM, транспорт, деньги?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{cityLoc} ilk gün nə etməliyəm: SIM, hava limanından şəhərə yol, pul dəyişmə?',
      en: 'What should I sort out on my first day in {city}: SIM, getting from the airport, money?',
      ru: 'Что сделать в первый день в {city}: SIM, дорога из аэропорта, обмен денег?',
    }),
  },
  {
    id: 'trip-arrival',
    triggers: ['idle', 'return'],
    priority: 95,
    cooldownH: 20,
    when: (c) => {
      if (tripPhase(c).toStart !== 0) return null;
      const city = findCity(c.destIso2);
      return { vars: { city: pick(city.name, c.lang), airport: city.airport } };
    },
    text: {
      az: '{cityDat} xoş gəldiniz! {airport} hava limanından şəhərə necə getməyi deyim?',
      en: 'Welcome to {city}! Want the easiest way from {airport} airport into town?',
      ru: 'Добро пожаловать в {city}! Подсказать, как добраться из аэропорта {airport}?',
    },
    cta: CTA.show,
    action: ask({
      az: '{airport} hava limanından {city} mərkəzinə ən rahat necə gedim və neçəyə başa gəlir?',
      en: 'What is the easiest way from {airport} airport to central {city}, and how much does it cost?',
      ru: 'Как удобнее всего добраться из аэропорта {airport} в центр {city} и сколько это стоит?',
    }),
  },
  {
    id: 'trip-morning',
    triggers: ['idle', 'return'],
    screens: ['home', 'route', 'explore'],
    priority: 80,
    cooldownH: 16,
    when: (c) => (tripPhase(c).phase === 'during' && c.now.getHours() >= 6 && c.now.getHours() < 11 ? {} : null),
    text: {
      az: 'Sabahınız xeyir! Bugünkü marşrutu birlikdə quraq?',
      en: 'Good morning! Shall we plan today’s route together?',
      ru: 'Доброе утро! Составим маршрут на сегодня?',
    },
    cta: CTA.plan,
    action: go('/route'),
  },
  {
    id: 'trip-dinner',
    triggers: ['idle', 'return'],
    priority: 80,
    cooldownH: 16,
    when: (c) => {
      const h = c.now.getHours();
      if (tripPhase(c).phase !== 'during' || h < 17 || h >= 22) return null;
      const diet = c.diets[0];
      return { vars: { city: pick(findCity(c.destIso2).name, c.lang), diet: diet ? pick(dietNames[diet], c.lang) : '' } };
    },
    text: {
      az: 'Acmısınız? Yaxınlıqda şam yeməyi üçün yer təklif edim?',
      en: 'Getting hungry? Want a dinner spot nearby?',
      ru: 'Проголодались? Подсказать, где поужинать рядом?',
    },
    cta: CTA.show,
    action: (c, v) => ({
      type: 'ask',
      prompt: fill(
        pick(
          v.diet
            ? { az: '{cityLoc} bu axşam {diet} şam yeməyi üçün yaxşı yer məsləhət gör.', en: 'Suggest a good {diet} dinner place in {city} for tonight.', ru: 'Посоветуй хорошее место в {city}, где сегодня можно поужинать ({diet} еда).' }
            : { az: '{cityLoc} bu axşam şam yeməyi üçün yaxşı yerli restoran məsləhət gör.', en: 'Suggest a good local restaurant in {city} for dinner tonight.', ru: 'Посоветуй хороший местный ресторан в {city} на ужин сегодня.' },
          c.lang
        ),
        v
      ),
    }),
  },
  {
    id: 'trip-night-safety',
    triggers: ['idle', 'return'],
    priority: 85,
    cooldownH: 24,
    when: (c) => {
      const h = c.now.getHours();
      if (tripPhase(c).phase !== 'during' || (h >= 5 && h < 23)) return null;
      const city = findCity(c.destIso2);
      return { vars: { city: pick(city.name, c.lang), sos: city.emergency } };
    },
    text: {
      az: 'Gecə gəzirsiniz? Yadda saxlayın: təcili yardım nömrəsi {sos}. Təhlükəsiz yolu deyim?',
      en: 'Out late? Keep this handy: emergency number {sos}. Want safe-walk tips?',
      ru: 'Гуляете ночью? Запомните: экстренный номер {sos}. Подсказать, как безопасно добраться?',
    },
    cta: CTA.ask,
    action: ask({
      az: '{cityLoc} gecə gəzmək təhlükəsizdirmi? Hansı ərazilərdən qaçım və gecə nəqliyyatı varmı?',
      en: 'Is it safe to walk around {city} at night? Which areas should I avoid, and is there night transport?',
      ru: 'Безопасно ли гулять ночью в {city}? Каких районов избегать и есть ли ночной транспорт?',
    }),
  },
  {
    id: 'trip-last-day',
    triggers: ['idle', 'return'],
    priority: 85,
    cooldownH: 20,
    when: (c) => {
      const t = tripPhase(c);
      return t.phase === 'during' && t.toEnd === 0 && t.toStart < 0 ? { vars: { city: pick(findCity(c.destIso2).name, c.lang) } } : null;
    },
    text: {
      az: '{cityLoc} son gününüzdür! Suvenir ideyaları lazımdır?',
      en: 'Last day in {city}! Need souvenir ideas?',
      ru: 'Последний день в {city}! Подсказать идеи сувениров?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{cityAbl} hansı suvenirləri almağa dəyər və haradan?',
      en: 'Which souvenirs are worth buying in {city}, and where?',
      ru: 'Какие сувениры стоит купить в {city} и где?',
    }),
  },
  {
    id: 'trip-after',
    triggers: ['idle', 'return'],
    screens: ['home', 'community', 'profile'],
    priority: 75,
    cooldownH: ONCE,
    when: (c) => {
      const t = tripPhase(c);
      return t.phase === 'after' && t.toEnd >= -7 ? { key: `trip-after:${c.trip.end}`, vars: { city: pick(findCity(c.destIso2).name, c.lang) } } : null;
    },
    text: {
      az: '{city} necə keçdi? Təəssüratlarınızı İcmada paylaşın, başqalarına da kömək olar.',
      en: 'How was {city}? Share it in Community — it helps the next traveller.',
      ru: 'Как прошла поездка в {city}? Поделитесь в Сообществе — это поможет другим.',
    },
    cta: CTA.open,
    action: go('/community'),
  },

  // ===== Events ("did you know there's a festival…")
  {
    id: 'event-on-trip',
    triggers: ['idle'],
    screens: ['home', 'explore', 'culture', 'route', 'saved'],
    priority: 90,
    cooldownH: ONCE,
    when: (c, fresh) => {
      const ev = datedEvents(c.destIso2).find(
        (e) => e.start <= c.trip.end && e.end >= c.trip.start && e.end >= isoOf(c.now) && fresh(`event-on-trip:${e.id}`)
      );
      return ev ? { key: `event-on-trip:${ev.id}`, vars: { event: pick(ev.title, c.lang), date: pick(dateLabel(ev), c.lang) } } : null;
    },
    text: {
      az: 'Bilirdiniz? Səfəriniz zamanı «{event}» keçiriləcək ({date}). Baxaq?',
      en: 'Did you know? “{event}” is on during your trip ({date}). Take a look?',
      ru: 'А вы знали? Во время поездки пройдёт «{event}» ({date}). Посмотрим?',
    },
    cta: CTA.show,
    action: go('/explore?view=explore&tab=events'),
  },
  {
    id: 'event-soon',
    triggers: ['idle'],
    screens: ['home', 'explore', 'culture', 'community'],
    priority: 65,
    cooldownH: ONCE,
    when: (c, fresh) => {
      const today = isoOf(c.now);
      const ev = datedEvents(c.destIso2).find((e) => {
        const d = daysUntil(e.start, c.now);
        return d >= 0 && d <= 21 && e.end >= today && fresh(`event-soon:${e.id}`) && fresh(`event-on-trip:${e.id}`);
      });
      return ev ? { key: `event-soon:${ev.id}`, vars: { event: pick(ev.title, c.lang), date: pick(dateLabel(ev), c.lang) } } : null;
    },
    text: {
      az: 'Tezliklə: «{event}», {date}. Ətraflı göstərim?',
      en: 'Coming up: “{event}” on {date}. Want the details?',
      ru: 'Скоро: «{event}», {date}. Показать подробнее?',
    },
    cta: CTA.show,
    action: go('/explore?view=explore&tab=events'),
  },
  {
    id: 'weekend-plans',
    triggers: ['idle'],
    screens: ['home', 'explore'],
    priority: 55,
    cooldownH: 72,
    when: (c) => {
      const d = c.now.getDay();
      return d === 5 || d === 6 || d === 0 ? { vars: { city: pick(findCity(c.destIso2).name, c.lang) } } : null;
    },
    text: {
      az: 'Həftəsonu üçün plan var? {cityLoc} nə baş verdiyini bilirəm.',
      en: 'Weekend plans? I know what’s on in {city}.',
      ru: 'Планы на выходные? Я знаю, что интересного в {city}.',
    },
    cta: CTA.show,
    action: go('/explore?view=explore&tab=events'),
  },

  // ===== Screen-specific help
  {
    id: 'home-intro',
    triggers: ['idle'],
    screens: ['home'],
    priority: 92,
    cooldownH: ONCE,
    when: (c) => (c.guideOpens === 0 ? { vars: { city: pick(findCity(c.destIso2).name, c.lang) } } : null),
    text: {
      az: 'Salam! Mən sizin bələdçinizəm. {city} ilə bağlı istənilən sualı 24/7 verə bilərsiniz.',
      en: 'Hi! I’m your guide. Ask me anything about {city}, any time.',
      ru: 'Привет! Я ваш гид. Спрашивайте что угодно о городе {city} — в любое время.',
    },
    cta: CTA.chat,
    action: open,
  },
  {
    id: 'culture-etiquette',
    triggers: ['idle'],
    screens: ['culture'],
    priority: 65,
    cooldownH: 72,
    when: (c) => ({ vars: { country: pick(findCountry(c.destIso2).name, c.lang) } }),
    text: {
      az: '{countryLoc} nə ayıb sayılır? Turistlərin ən çox etdiyi 5 səhvi deyim?',
      en: 'What’s rude in {country}? Want the top 5 mistakes tourists make?',
      ru: 'Что считается невежливым в стране {country}? Рассказать о 5 частых ошибках туристов?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{countryLoc} turistlərin ən çox etdiyi 5 etiket səhvi hansıdır?',
      en: 'What are the top 5 etiquette mistakes tourists make in {country}?',
      ru: 'Какие 5 ошибок этикета чаще всего совершают туристы в стране {country}?',
    }),
  },
  {
    id: 'culture-tipping',
    triggers: ['idle'],
    screens: ['culture', 'explore'],
    priority: 60,
    cooldownH: ONCE,
    when: (c) => ({ vars: { country: pick(findCountry(c.destIso2).name, c.lang) } }),
    text: {
      az: '{countryLoc} çay pulu verilir, ya yox? 10 saniyəyə izah edim.',
      en: 'Tipping in {country}: yes or no? I can explain in 10 seconds.',
      ru: 'Чаевые в стране {country}: давать или нет? Объясню за 10 секунд.',
    },
    cta: CTA.ask,
    action: ask({
      az: '{countryLoc} çay pulu necədir: restoranda, taksidə, oteldə nə qədər vermək lazımdır?',
      en: 'How does tipping work in {country}: restaurants, taxis, hotels — how much?',
      ru: 'Как принято давать чаевые в стране {country}: в ресторане, такси, отеле — сколько?',
    }),
  },
  {
    id: 'culture-phrases',
    triggers: ['idle'],
    screens: ['culture', 'home'],
    priority: 50,
    cooldownH: 7 * 24,
    when: (c) => (c.homeIso2 === c.destIso2 ? null : { vars: { country: pick(findCountry(c.destIso2).name, c.lang) } }),
    text: {
      az: 'Yerli dildə 5 lazımlı ifadə öyrənmək istəyirsiniz? Salam, sağ ol, neçəyədir…',
      en: 'Want 5 handy local phrases? Hello, thank you, how much…',
      ru: 'Выучим 5 полезных фраз на местном языке? Привет, спасибо, сколько стоит…',
    },
    cta: CTA.yes,
    action: ask({
      az: '{countryLoc} işimə yarayacaq 5 sadə ifadəni tələffüzü ilə yaz.',
      en: 'Teach me 5 useful phrases for {country} with pronunciation.',
      ru: 'Научи 5 полезным фразам для страны {country} с произношением.',
    }),
  },
  {
    id: 'culture-money',
    triggers: ['idle'],
    screens: ['culture', 'home', 'explore'],
    priority: 52,
    cooldownH: ONCE,
    when: (c) => (c.homeIso2 === c.destIso2 ? null : { vars: { country: pick(findCountry(c.destIso2).name, c.lang), cur: findCountry(c.destIso2).currency } }),
    text: {
      az: '{countryLoc} kart keçir, ya nağd lazımdır? Pul dəyişməzdən əvvəl soruşun.',
      en: 'Card or cash in {country}? Ask me before you exchange money.',
      ru: 'Карта или наличные в стране {country}? Спросите, прежде чем менять деньги.',
    },
    cta: CTA.ask,
    action: ask({
      az: '{countryLoc} kartla ödəmək olur? {cur} nağd pulu harada sərfəli dəyişim?',
      en: 'Can I pay by card in {country}? Where is the best place to get {cur} cash?',
      ru: 'Можно ли платить картой в стране {country}? Где выгоднее получить наличные {cur}?',
    }),
  },
  {
    id: 'explore-diet',
    triggers: ['idle'],
    screens: ['explore'],
    priority: 72,
    cooldownH: 48,
    when: (c) => {
      if (c.exploreTab && c.exploreTab !== 'food') return null;
      const diet = c.diets[0];
      return diet ? { vars: { diet: pick(dietNames[diet], c.lang), city: pick(findCity(c.destIso2).name, c.lang) } } : null;
    },
    text: {
      az: '{diet} yemək axtarırsınız? {cityLoc} yoxlanılmış yerləri tapım.',
      en: 'Looking for {diet} food? I can find trusted places in {city}.',
      ru: 'Ищете {diet} еду? Найду проверенные места в {city}.',
    },
    cta: CTA.show,
    action: ask({
      az: '{cityLoc} {diet} yemək üçün ən yaxşı 3 yer hansıdır?',
      en: 'What are the 3 best places for {diet} food in {city}?',
      ru: 'Назови 3 лучших места в {city}, где есть {diet} еда.',
    }),
  },
  {
    id: 'explore-dishes',
    triggers: ['idle'],
    screens: ['explore'],
    priority: 58,
    cooldownH: ONCE,
    when: (c) => (c.exploreTab && c.exploreTab !== 'food' ? null : { vars: { city: pick(findCity(c.destIso2).name, c.lang) } }),
    text: {
      az: 'Nədən başlayacağınızı bilmirsiniz? {cityLoc} ilk dadmalı olduğunuz 3 yeməyi deyim?',
      en: 'Not sure where to start? Want the 3 dishes to try first in {city}?',
      ru: 'Не знаете, с чего начать? Назвать 3 блюда, которые стоит попробовать в {city}?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{cityLoc} ilk növbədə hansı 3 yerli yeməyi dadmalıyam?',
      en: 'Which 3 local dishes should I try first in {city}?',
      ru: 'Какие 3 местных блюда стоит попробовать первыми в {city}?',
    }),
  },
  {
    id: 'explore-events-pick',
    triggers: ['idle'],
    screens: ['explore'],
    priority: 68,
    cooldownH: 72,
    when: (c) => (c.exploreTab === 'events' ? { vars: { city: pick(findCity(c.destIso2).name, c.lang) } } : null),
    text: {
      az: 'Çox seçim var? Səfər tarixlərinizə uyğun ən maraqlı tədbirləri seçim.',
      en: 'Too many options? I’ll pick the best events for your dates.',
      ru: 'Слишком много вариантов? Выберу лучшие события на ваши даты.',
    },
    cta: CTA.yes,
    action: (c, v) => ({
      type: 'ask',
      prompt: fill(
        pick({
          az: '{start} – {end} tarixlərində {cityLoc} hansı tədbirlərə getməyə dəyər?',
          en: 'Which events in {city} are worth going to between {start} and {end}?',
          ru: 'Какие события в {city} стоит посетить с {start} по {end}?',
        }, c.lang),
        { ...v, start: c.trip.start, end: c.trip.end }
      ),
    }),
  },
  {
    id: 'route-intro',
    triggers: ['idle'],
    screens: ['route'],
    priority: 70,
    cooldownH: ONCE,
    text: {
      az: 'Marşrutu sizin yerinizə qura bilərəm: nə görmək istədiyinizi deyin, qalanı məndə.',
      en: 'I can build the route for you — tell me what you want to see, I’ll do the rest.',
      ru: 'Могу составить маршрут за вас: скажите, что хотите увидеть, остальное — моё.',
    },
    cta: CTA.plan,
    action: open,
  },
  {
    id: 'route-from-saved',
    triggers: ['idle'],
    screens: ['route', 'saved', 'home'],
    priority: 78,
    cooldownH: 48,
    when: (c) => {
      const n = c.saved.restaurants.length + c.saved.events.length;
      return n >= 2 ? { vars: { n } } : null;
    },
    text: {
      az: '{n} yer yadda saxlamısınız. Onlardan rahat bir günlük marşrut quraq?',
      en: 'You’ve saved {n} places. Want me to turn them into a day plan?',
      ru: 'Вы сохранили мест: {n}. Составить из них план на день?',
    },
    cta: CTA.plan,
    action: go('/route'),
  },
  {
    id: 'saved-empty',
    triggers: ['idle'],
    screens: ['saved'],
    priority: 70,
    cooldownH: 72,
    when: (c) =>
      c.saved.restaurants.length + c.saved.events.length + c.saved.routes.length === 0
        ? { vars: { city: pick(findCity(c.destIso2).name, c.lang) } }
        : null,
    text: {
      az: 'Hələ heç nə saxlamamısınız. {cityLoc} mütləq görməli yerləri deyim?',
      en: 'Nothing saved yet. Want the must-see places in {city}?',
      ru: 'Пока ничего не сохранено. Подсказать, что обязательно посмотреть в {city}?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{cityLoc} mütləq görməli olduğum 5 yer hansıdır?',
      en: 'What are the 5 must-see places in {city}?',
      ru: 'Какие 5 мест обязательно стоит посмотреть в {city}?',
    }),
  },
  {
    id: 'community-ask',
    triggers: ['idle'],
    screens: ['community'],
    priority: 55,
    cooldownH: 72,
    text: {
      az: 'Sualınız var? Əvvəl mənə yazın, cavab tapmasaq İcmada soruşarıq.',
      en: 'Got a question? Ask me first — if I can’t help, the Community can.',
      ru: 'Есть вопрос? Сначала спросите меня, а если не помогу — спросим Сообщество.',
    },
    cta: CTA.chat,
    action: open,
  },
  {
    id: 'discover-gem',
    triggers: ['idle'],
    screens: ['discover'],
    priority: 65,
    cooldownH: 72,
    when: (c) => ({ vars: { city: pick(findCity(c.destIso2).name, c.lang) } }),
    text: {
      az: 'Turistlərin çoxunun bilmədiyi bir yer deyim?',
      en: 'Want a hidden gem most tourists miss?',
      ru: 'Рассказать о месте, которое пропускают большинство туристов?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{cityLoc} turistlərin az bildiyi, amma getməyə dəyən bir yer məsləhət gör.',
      en: 'Recommend a hidden gem in {city} that most tourists miss.',
      ru: 'Посоветуй малоизвестное, но стоящее место в {city}.',
    }),
  },
  {
    id: 'profile-interests',
    triggers: ['idle'],
    screens: ['profile'],
    priority: 72,
    cooldownH: 7 * 24,
    when: (c) => (c.interests.length === 0 ? {} : null),
    text: {
      az: 'Maraqlarınızı əlavə edin, məsləhətlərimi sizə uyğunlaşdırım.',
      en: 'Add your interests and I’ll tailor my tips to you.',
      ru: 'Добавьте интересы — и я подберу советы под вас.',
    },
    cta: CTA.open,
    action: go('/preferences'),
  },
  {
    id: 'profile-badges',
    triggers: ['idle'],
    screens: ['profile', 'passport'],
    priority: 45,
    cooldownH: 7 * 24,
    text: {
      az: 'Gəzdiyiniz ölkələr üçün badge toplaya bilərsiniz. Baxmaq istəyirsiniz?',
      en: 'You can collect badges for the countries you visit. Take a look?',
      ru: 'За посещённые страны можно собирать значки. Посмотрим?',
    },
    cta: CTA.show,
    action: go('/badges'),
  },

  // ===== Traveller type
  {
    id: 'type-student',
    triggers: ['idle'],
    screens: ['home', 'explore', 'culture'],
    priority: 62,
    cooldownH: ONCE,
    when: (c) => (c.travelerType === 'student' ? { vars: { city: pick(findCity(c.destIso2).name, c.lang) } } : null),
    text: {
      az: '{cityLoc} tələbələr üçün çoxlu endirim var. Siyahını verim?',
      en: 'Students get plenty of discounts in {city}. Want the list?',
      ru: 'В {city} много скидок для студентов. Дать список?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{cityLoc} tələbələr üçün hansı endirimlər var: nəqliyyat, muzeylər, yemək?',
      en: 'What student discounts are there in {city}: transport, museums, food?',
      ru: 'Какие студенческие скидки есть в {city}: транспорт, музеи, еда?',
    }),
  },
  {
    id: 'type-expat',
    triggers: ['idle'],
    screens: ['home', 'culture'],
    priority: 62,
    cooldownH: ONCE,
    when: (c) => (c.travelerType === 'expat' ? { vars: { country: pick(findCountry(c.destIso2).name, c.lang) } } : null),
    text: {
      az: '{countryDat} köçürsünüz? Kirayə, bank və yaşayış icazəsini addım-addım izah edim.',
      en: 'Moving to {country}? I can walk you through renting, banking and residence permits.',
      ru: 'Переезжаете в страну {country}? Объясню по шагам: аренда, банк, ВНЖ.',
    },
    cta: CTA.yes,
    action: ask({
      az: '{countryDat} köçəndə ilk ay nələri etməliyəm: kirayə, bank hesabı, yaşayış icazəsi?',
      en: 'What should I do in my first month after moving to {country}: renting, bank account, residence permit?',
      ru: 'Что сделать в первый месяц после переезда в страну {country}: аренда, банковский счёт, ВНЖ?',
    }),
  },
  {
    id: 'type-tourist-first',
    triggers: ['idle'],
    screens: ['home', 'culture'],
    priority: 58,
    cooldownH: ONCE,
    when: (c) => (c.travelerType === 'tourist' && c.homeIso2 !== c.destIso2 ? { vars: { country: pick(findCountry(c.destIso2).name, c.lang) } } : null),
    text: {
      az: '{countryDat} ilk dəfədir gedirsiniz? Getməmişdən əvvəl bilməli 3 şeyi deyim?',
      en: 'First time in {country}? Want 3 things to know before you go?',
      ru: 'Впервые в стране {country}? Рассказать 3 вещи, которые важно знать заранее?',
    },
    cta: CTA.yes,
    action: ask({
      az: '{countryDat} ilk dəfə gedən turist mütləq hansı 3 şeyi bilməlidir?',
      en: 'What are the 3 most important things a first-time visitor to {country} should know?',
      ru: 'Какие 3 самые важные вещи нужно знать, впервые едучи в страну {country}?',
    }),
  },

  // ===== Getting people to try the guide
  {
    id: 'try-me',
    triggers: ['idle'],
    priority: 40,
    cooldownH: 24,
    when: (c) => (c.guideOpens < 2 ? { vars: { city: pick(findCity(c.destIso2).name, c.lang) } } : null),
    text: {
      az: 'Məni yoxlayın: «{cityLoc} metro biletini necə alım?»',
      en: 'Try me: “How do I buy a metro ticket in {city}?”',
      ru: 'Проверьте меня: «Как купить билет на метро в {city}?»',
    },
    cta: CTA.ask,
    action: ask({
      az: '{cityLoc} metro və ya avtobus biletini necə alım?',
      en: 'How do I buy a metro or bus ticket in {city}?',
      ru: 'Как купить билет на метро или автобус в {city}?',
    }),
  },
  {
    id: 'long-session',
    triggers: ['idle'],
    priority: 50,
    cooldownH: 24,
    when: (c) => (c.sessionMinutes >= 8 && c.guideOpens < 3 ? {} : null),
    text: {
      az: 'Xeyli vaxtdır baxırsınız. Qısa yol istəyirsiniz? Sadəcə soruşun.',
      en: 'You’ve been exploring for a while. Want a shortcut? Just ask me.',
      ru: 'Вы уже давно здесь. Хотите короче? Просто спросите меня.',
    },
    cta: CTA.chat,
    action: open,
  },
  {
    id: 'hello',
    triggers: ['idle'],
    priority: 10,
    cooldownH: 4,
    text: {
      az: 'Salam! Nəsə lazımdır? Kömək edə bilərəm.',
      en: 'Hey! Can I help you with anything?',
      ru: 'Привет! Чем-нибудь помочь?',
    },
    cta: CTA.chat,
    action: open,
  },
  {
    id: 'hello-2',
    triggers: ['idle'],
    priority: 10,
    cooldownH: 4,
    text: {
      az: 'Fikirləşirsiniz? Sualınızı yazın, bir neçə saniyəyə cavab verim.',
      en: 'Thinking it over? Ask me — I answer in seconds.',
      ru: 'Раздумываете? Спросите — отвечу за секунды.',
    },
    cta: CTA.chat,
    action: open,
  },
];

/** Picks the tip for this moment, or null when nothing fits (or everything was shown recently). */
export function pickNudge(c: NudgeContext): Nudge | null {
  const nowMs = c.now.getTime();
  const freshFor = (cooldownH: number) => (key: string) => {
    const last = c.seen[key];
    if (!last) return true;
    return cooldownH !== ONCE && nowMs - last >= cooldownH * HOUR;
  };

  const candidates: { rule: Rule; match: Match; key: string }[] = [];
  for (const rule of rules) {
    if (!rule.triggers.includes(c.trigger)) continue;
    if (rule.screens && !rule.screens.includes(c.screen)) continue;
    const fresh = freshFor(rule.cooldownH);
    if (!fresh(rule.id)) continue;
    const match = rule.when ? rule.when(c, fresh) : {};
    if (!match) continue;
    const key = match.key ?? rule.id;
    if (!fresh(key)) continue;
    candidates.push({ rule, match, key });
  }
  if (!candidates.length) return null;

  // Highest priority first; pick at random among those close to the top, for variety.
  candidates.sort((a, b) => b.rule.priority - a.rule.priority);
  const top = candidates[0].rule.priority;
  const pool = candidates.filter((x) => x.rule.priority >= top - 10).slice(0, 3);
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const vars = { ...baseVars(c), ...chosen.match.vars };
  return {
    key: chosen.key,
    text: fill(pick(chosen.rule.text, c.lang), vars),
    cta: pick(chosen.rule.cta, c.lang),
    action: chosen.match.action ?? chosen.rule.action(c, vars),
  };
}

/** Which kind of screen a path is, for matching tips. */
export function screenOf(path: string, params: { view?: string; tab?: string }): Screen {
  const p = path || '/';
  if (p === '/' || p === '/index') return 'home';
  if (p === '/explore') return params.view === 'explore' || (!params.view && params.tab) ? 'explore' : 'culture';
  if (p === '/culture') return 'culture';
  const first = p.split('/')[1] as Screen;
  return (['route', 'community', 'profile', 'saved', 'discover', 'badges', 'passport'] as Screen[]).includes(first) ? first : 'other';
}

/** Seconds of no tapping before the guide speaks up, per screen. Reading-heavy screens wait longer. */
export function idleSecondsFor(screen: Screen) {
  switch (screen) {
    case 'home':
    case 'saved':
    case 'profile':
      return 25;
    case 'culture':
    case 'community':
    case 'discover':
      return 45; // people read here: don't interrupt too soon
    default:
      return 30;
  }
}

/** Number of rules, for docs/tests. */
export const nudgeRuleCount = rules.length;
