import type { BannerColor } from '../state/useAppStore';

export type BadgeDifficulty = 'easy' | 'medium' | 'hard' | 'legendary';
export type BadgeCategory = 'explorer' | 'food_culture' | 'planner' | 'community';

export type BadgeId =
  | 'first_footprint'
  | 'culture_curious'
  | 'identity_builder'
  | 'gastro_nomad'
  | 'route_architect'
  | 'social_spark'
  | 'festival_chaser'
  | 'borderless_traveler'
  | 'community_connector'
  | 'zeroshock_master'
  | 'city_wanderer'
  | 'world_tour'
  | 'world_gourmet'
  | 'music_soul'
  | 'grand_planner'
  | 'map_virtuoso'
  | 'ready_to_fly'
  | 'guide_buddy';

type L = { az: string; en: string; ru: string };

export type BadgeContext = {
  savedRestaurants: number;
  savedEvents: number;
  savedRoutes: number;
  travelHistoryCount: number;
  followingCount: number;
  hasUsername: boolean;
  bioLength: number;
  exploredCulture: boolean;
  exploredDiscoverExtra: boolean;
  hasCustomDates?: boolean;
  interestsCount?: number;
};

export type BadgeProgress = {
  current: number;
  target: number;
  unlocked: boolean;
};

export type BadgeDef = {
  id: BadgeId;
  category: BadgeCategory;
  difficulty: BadgeDifficulty;
  title: L;
  tagline: L;
  howToEarn: L;
  evaluate: (ctx: BadgeContext) => BadgeProgress;
};

export const BADGE_CATEGORIES: { id: BadgeCategory; label: L }[] = [
  { id: 'explorer', label: { az: 'Kəşfiyyat', en: 'Exploration', ru: 'Открытия' } },
  { id: 'food_culture', label: { az: 'Mətbəx və Mədəniyyət', en: 'Food & Culture', ru: 'Кухня и культура' } },
  { id: 'planner', label: { az: 'Marşrut və Plan', en: 'Routes & Plan', ru: 'Маршруты и план' } },
  { id: 'community', label: { az: 'İcma və Profil', en: 'Community & Profile', ru: 'Сообщество' } },
];

export const TIER_STYLE: Record<
  BadgeDifficulty,
  {
    primary: string;
    secondary: string;
    bgTint: string;
    darkBgTint: string;
    ring: string;
    label: L;
  }
> = {
  easy: {
    primary: '#CD7F32',
    secondary: '#F5B971',
    bgTint: '#FDF3E7',
    darkBgTint: '#261A10',
    ring: '#E89B54',
    label: { az: 'Asan · Bürünc', en: 'Easy · Bronze', ru: 'Легко · Бронза' },
  },
  medium: {
    primary: '#3760F9',
    secondary: '#93B4FD',
    bgTint: '#EEF2FF',
    darkBgTint: '#141A33',
    ring: '#6D8DFB',
    label: { az: 'Orta · Gümüş', en: 'Medium · Silver', ru: 'Средне · Серебро' },
  },
  hard: {
    primary: '#D97706',
    secondary: '#FCD34D',
    bgTint: '#FEF8E6',
    darkBgTint: '#261E0B',
    ring: '#F59E0B',
    label: { az: 'Çətin · Qızıl', en: 'Hard · Gold', ru: 'Сложно · Золото' },
  },
  legendary: {
    primary: '#06B6D4',
    secondary: '#D2FC59',
    bgTint: '#ECFEFF',
    darkBgTint: '#0D2329',
    ring: '#22D3EE',
    label: { az: 'Əfsanəvi · Almaz', en: 'Legendary · Diamond', ru: 'Легенда · Алмаз' },
  },
};

export const BADGE_DEFS: BadgeDef[] = [
  // EXPLORER
  {
    id: 'first_footprint',
    category: 'explorer',
    difficulty: 'easy',
    title: { az: 'İlk Addım', en: 'First Footprint', ru: 'Первый шаг' },
    tagline: {
      az: 'Böyük səyahətlər ilk seçilmiş ünvanla başlayır.',
      en: 'Every great journey begins with your first saved spot.',
      ru: 'Большое путешествие начинается с первого сохранённого места.',
    },
    howToEarn: {
      az: '“Kəşf et” bölməsindən ən azı 1 restoran və ya tədbiri yadda saxlayın.',
      en: 'Save at least 1 restaurant or event in the Explore tab.',
      ru: 'Сохраните хотя бы 1 ресторан или событие во вкладке «Обзор».',
    },
    evaluate: (ctx) => ({
      current: Math.min(1, ctx.savedRestaurants + ctx.savedEvents),
      target: 1,
      unlocked: ctx.savedRestaurants + ctx.savedEvents >= 1,
    }),
  },
  {
    id: 'city_wanderer',
    category: 'explorer',
    difficulty: 'easy',
    title: { az: 'Şəhər Gəzintisi', en: 'City Wanderer', ru: 'Городской странник' },
    tagline: {
      az: 'Hər yeni ölkə yeni bir səhifədir.',
      en: 'Every new country opens a fresh chapter.',
      ru: 'Каждая новая страна открывает новую главу.',
    },
    howToEarn: {
      az: 'Səyahət tarixçənizdə ən azı 1 ölkə qeyd edin.',
      en: 'Add at least 1 visited country in your travel history.',
      ru: 'Добавьте хотя бы 1 страну в историю путешествий.',
    },
    evaluate: (ctx) => ({
      current: Math.min(1, ctx.travelHistoryCount),
      target: 1,
      unlocked: ctx.travelHistoryCount >= 1,
    }),
  },
  {
    id: 'borderless_traveler',
    category: 'explorer',
    difficulty: 'hard',
    title: { az: 'Sərhədsiz Qərib', en: 'Borderless Traveler', ru: 'Без границ' },
    tagline: {
      az: 'Pasportunda müxtəlif ölkələrin izləri var.',
      en: 'Collecting stamps and perspective across borders.',
      ru: 'Штампы разных стран и опыт без границ.',
    },
    howToEarn: {
      az: 'Səyahət tarixçənizə ən azı 3 fərqli ölkə əlavə edin.',
      en: 'Record at least 3 visited countries in your travel history.',
      ru: 'Добавьте не менее 3 разных стран в историю путешествий.',
    },
    evaluate: (ctx) => ({
      current: Math.min(3, ctx.travelHistoryCount),
      target: 3,
      unlocked: ctx.travelHistoryCount >= 3,
    }),
  },
  {
    id: 'world_tour',
    category: 'explorer',
    difficulty: 'legendary',
    title: { az: 'Dünya Turu', en: 'World Tour', ru: 'Кругосветка' },
    tagline: {
      az: 'Yeddi ölkənin küləyini görmüş əsl səyyah.',
      en: 'A seasoned globetrotter across seven nations.',
      ru: 'Опытный путешественник, покоривший семь стран.',
    },
    howToEarn: {
      az: 'Səyahət tarixçənizdə 7 və ya daha çox ölkə toplayın.',
      en: 'Collect 7 or more countries in your travel history.',
      ru: 'Соберите 7 или более стран в истории путешествий.',
    },
    evaluate: (ctx) => ({
      current: Math.min(7, ctx.travelHistoryCount),
      target: 7,
      unlocked: ctx.travelHistoryCount >= 7,
    }),
  },

  // FOOD & CULTURE
  {
    id: 'culture_curious',
    category: 'food_culture',
    difficulty: 'easy',
    title: { az: 'Mədəniyyət Bələdçisi', en: 'Culture Explorer', ru: 'Знаток традиций' },
    tagline: {
      az: 'Gəzdiyin ölkənin ruhunu adətlərindən tanı.',
      en: 'Respect begins with understanding local etiquette.',
      ru: 'Уважение начинается с понимания местных традиций.',
    },
    howToEarn: {
      az: '“Mədəniyyət” bölməsinə daxil olub təyinat ölkəsinin etiket və qaydalarını oxuyun.',
      en: 'Open the Culture tab and review your destination’s local customs.',
      ru: 'Откройте вкладку «Культура» и изучите этикет страны назначения.',
    },
    evaluate: (ctx) => ({
      current: ctx.exploredCulture ? 1 : 0,
      target: 1,
      unlocked: ctx.exploredCulture,
    }),
  },
  {
    id: 'gastro_nomad',
    category: 'food_culture',
    difficulty: 'medium',
    title: { az: 'Qastronom Səyyah', en: 'Gastro Nomad', ru: 'Гастро-кочевник' },
    tagline: {
      az: 'Hər mədəniyyəti dadı ilə kəşf edən gurman.',
      en: 'Discovering every city one authentic table at a time.',
      ru: 'Открывает города через аутентичную кухню и вкусы.',
    },
    howToEarn: {
      az: '“Kəşf et” bölməsində 3 və ya daha çox restoranı yadda saxlayın.',
      en: 'Bookmark 3 or more restaurants across Explore.',
      ru: 'Сохраните 3 или более ресторанов во вкладке «Обзор».',
    },
    evaluate: (ctx) => ({
      current: Math.min(3, ctx.savedRestaurants),
      target: 3,
      unlocked: ctx.savedRestaurants >= 3,
    }),
  },
  {
    id: 'music_soul',
    category: 'food_culture',
    difficulty: 'medium',
    title: { az: 'Ritm və Stil', en: 'Rhythm & Style', ru: 'Ритм и стиль' },
    tagline: {
      az: 'Yerli musiqi və ənənəvi geyimlərin həvəskarı.',
      en: 'Tuned into local beats, ateliers, and heritage wear.',
      ru: 'Ценитель местной музыки, ателье и национального стиля.',
    },
    howToEarn: {
      az: '“Kəşf et”də Geyim və ya Musiqi bölməsinə baxın.',
      en: 'Visit the Clothing or Music tab in Explore.',
      ru: 'Откройте разделы «Одежда» или «Музыка» во вкладке «Обзор».',
    },
    evaluate: (ctx) => ({
      current: ctx.exploredDiscoverExtra ? 1 : 0,
      target: 1,
      unlocked: ctx.exploredDiscoverExtra,
    }),
  },
  {
    id: 'festival_chaser',
    category: 'food_culture',
    difficulty: 'hard',
    title: { az: 'Festival Ovçusu', en: 'Festival Chaser', ru: 'Охотник за фестивалями' },
    tagline: {
      az: 'Konsertlər, milli bayramlar və şəhərin canlı nəbzi.',
      en: 'Chasing live stages, local festivals, and city celebrations.',
      ru: 'Живые концерты, фестивали и ритм больших городов.',
    },
    howToEarn: {
      az: '2+ tədbiri yadda saxlayın və Geyim/Musiqi bölməsini kəşf edin.',
      en: 'Save 2+ events and explore Clothing or Music in Explore.',
      ru: 'Сохраните 2+ события и изучите разделы «Одежда» или «Музыка».',
    },
    evaluate: (ctx) => ({
      current: Math.min(2, ctx.savedEvents) + (ctx.exploredDiscoverExtra ? 1 : 0),
      target: 3,
      unlocked: ctx.savedEvents >= 2 && ctx.exploredDiscoverExtra,
    }),
  },
  {
    id: 'world_gourmet',
    category: 'food_culture',
    difficulty: 'hard',
    title: { az: 'Dünya Gurmanı', en: 'World Gourmet', ru: 'Мировой гурман' },
    tagline: {
      az: 'Küçə dadlarından Michelin süfrələrinə qədər.',
      en: 'From authentic street stalls to neighborhood gems.',
      ru: 'От уличных лавок до лучших локальных ресторанов.',
    },
    howToEarn: {
      az: '6 və ya daha çox restoranı yadda saxlayın.',
      en: 'Save 6 or more restaurants in Explore.',
      ru: 'Сохраните 6 или более ресторанов во вкладке «Обзор».',
    },
    evaluate: (ctx) => ({
      current: Math.min(6, ctx.savedRestaurants),
      target: 6,
      unlocked: ctx.savedRestaurants >= 6,
    }),
  },

  // PLANNER & ROUTES
  {
    id: 'ready_to_fly',
    category: 'planner',
    difficulty: 'easy',
    title: { az: 'Uçuşa Hazır', en: 'Ready to Fly', ru: 'Готов к вылету' },
    tagline: {
      az: 'Tarixlər seçilib, çamadan fikirdə hazırdır.',
      en: 'Dates locked in and itinerary taking shape.',
      ru: 'Даты выбраны, чемодан мысленно собран.',
    },
    howToEarn: {
      az: 'Profil və ya Ana səhifədə səfər tarixlərinizi qeyd edin.',
      en: 'Set your upcoming trip dates on Home or Profile.',
      ru: 'Выберите даты поездки на главной странице или в профиле.',
    },
    evaluate: (ctx) => ({
      current: ctx.hasCustomDates ? 1 : 0,
      target: 1,
      unlocked: Boolean(ctx.hasCustomDates),
    }),
  },
  {
    id: 'route_architect',
    category: 'planner',
    difficulty: 'medium',
    title: { az: 'Marşrut Memarı', en: 'Route Architect', ru: 'Архитектор маршрутов' },
    tagline: {
      az: 'Şəhərin ən ağıllı xəritəsini özün qurursan.',
      en: 'Turning scattered landmarks into a seamless city flow.',
      ru: 'Превращает разрозненные точки в идеальный городской маршрут.',
    },
    howToEarn: {
      az: '“Marşrut” bölməsində dayanacaqlar seçib ən azı 1 optimal marşrutu yadda saxlayın.',
      en: 'Optimize and save at least 1 city route from the Route tab.',
      ru: 'Постройте и сохраните хотя бы 1 оптимальный маршрут во вкладке «Маршрут».',
    },
    evaluate: (ctx) => ({
      current: Math.min(1, ctx.savedRoutes),
      target: 1,
      unlocked: ctx.savedRoutes >= 1,
    }),
  },
  {
    id: 'grand_planner',
    category: 'planner',
    difficulty: 'hard',
    title: { az: 'Böyük Planlayıcı', en: 'Grand Planner', ru: 'Мастер планирования' },
    tagline: {
      az: 'Hər gün üçün addım-addım hazır səyahət planı.',
      en: 'A dedicated city route built for every leg of the trip.',
      ru: 'Готовый пошаговый маршрут для каждого этапа поездки.',
    },
    howToEarn: {
      az: '3 və ya daha çox optimal şəhər marşrutu yadda saxlayın.',
      en: 'Save 3 or more optimized city routes.',
      ru: 'Сохраните 3 или более оптимальных маршрута.',
    },
    evaluate: (ctx) => ({
      current: Math.min(3, ctx.savedRoutes),
      target: 3,
      unlocked: ctx.savedRoutes >= 3,
    }),
  },
  {
    id: 'map_virtuoso',
    category: 'planner',
    difficulty: 'hard',
    title: { az: 'Xəritə Ustası', en: 'Map Virtuoso', ru: 'Виртуоз карты' },
    tagline: {
      az: 'Metro xətlərini, dayanacaqları və məkanları birləşdir.',
      en: 'Combining routes, food picks, and live events effortlessly.',
      ru: 'Объединяет маршруты, рестораны и события без усилий.',
    },
    howToEarn: {
      az: '2+ marşrut və 3+ tədbir yadda saxlayın.',
      en: 'Save 2+ routes and 3+ events.',
      ru: 'Сохраните 2+ маршрута и 3+ события.',
    },
    evaluate: (ctx) => ({
      current: Math.min(2, ctx.savedRoutes) + Math.min(3, ctx.savedEvents),
      target: 5,
      unlocked: ctx.savedRoutes >= 2 && ctx.savedEvents >= 3,
    }),
  },

  // COMMUNITY & PROFILE
  {
    id: 'identity_builder',
    category: 'community',
    difficulty: 'easy',
    title: { az: 'Səyyah Kartı', en: 'Traveler Identity', ru: 'Карта путешественника' },
    tagline: {
      az: 'Öz unikal imzanı icmada tanıtdır.',
      en: 'Give fellow travelers a glimpse into your travel spirit.',
      ru: 'Расскажите сообществу о своих интересах и стиле путешествий.',
    },
    howToEarn: {
      az: 'Profilinizdə unikal @username seçin və ən azı 8 simvolluq qısa bio yazın.',
      en: 'Set a unique @username and write a short bio (8+ characters) in your profile.',
      ru: 'Установите уникальный @username и напишите короткое био (8+ символов).',
    },
    evaluate: (ctx) => ({
      current: (ctx.hasUsername ? 1 : 0) + (ctx.bioLength >= 8 ? 1 : 0),
      target: 2,
      unlocked: ctx.hasUsername && ctx.bioLength >= 8,
    }),
  },
  {
    id: 'guide_buddy',
    category: 'community',
    difficulty: 'easy',
    title: { az: 'Maraq Çələngi', en: 'Curated Taste', ru: 'Круг интересов' },
    tagline: {
      az: 'Səni ifadə edən səyahət mövzularını seçdin.',
      en: 'Defined the travel topics that inspire you most.',
      ru: 'Выбраны темы, которые вдохновляют вас больше всего.',
    },
    howToEarn: {
      az: 'Profil redaktəsində ən azı 3 maraq sahəsi seçin.',
      en: 'Select at least 3 travel interests in Edit Profile.',
      ru: 'Выберите не менее 3 интересов в настройках профиля.',
    },
    evaluate: (ctx) => ({
      current: Math.min(3, ctx.interestsCount ?? 0),
      target: 3,
      unlocked: (ctx.interestsCount ?? 0) >= 3,
    }),
  },
  {
    id: 'social_spark',
    category: 'community',
    difficulty: 'medium',
    title: { az: 'İcma Qığılcımı', en: 'Community Spark', ru: 'Искра сообщества' },
    tagline: {
      az: 'Yollar başqa səyyahlarla bölüşəndə daha rəngarəngdir.',
      en: 'Travel inspiration grows when shared with others.',
      ru: 'Вдохновение в пути растёт, когда рядом единомышленники.',
    },
    howToEarn: {
      az: 'Səyyahlar siyahısından ən azı 1 digər istifadəçini təqib etməyə başlayın.',
      en: 'Follow at least 1 other traveler from the community list.',
      ru: 'Подпишитесь хотя бы на 1 путешественника из списка сообщества.',
    },
    evaluate: (ctx) => ({
      current: Math.min(1, ctx.followingCount),
      target: 1,
      unlocked: ctx.followingCount >= 1,
    }),
  },
  {
    id: 'community_connector',
    category: 'community',
    difficulty: 'hard',
    title: { az: 'Şəbəkə Ustası', en: 'Network Connector', ru: 'Мастер связей' },
    tagline: {
      az: 'Hər ölkədə tanış səs, hər şəhərdə yeni ilham.',
      en: 'Building a trusted circle of global explorers.',
      ru: 'Надёжный круг единомышленников по всему миру.',
    },
    howToEarn: {
      az: '3 və ya daha çox fərqli səyyahı təqib edin.',
      en: 'Follow 3 or more travelers across ZeroShock.',
      ru: 'Подпишитесь на 3 или более путешественников в ZeroShock.',
    },
    evaluate: (ctx) => ({
      current: Math.min(3, ctx.followingCount),
      target: 3,
      unlocked: ctx.followingCount >= 3,
    }),
  },
  {
    id: 'zeroshock_master',
    category: 'community',
    difficulty: 'legendary',
    title: { az: 'ZeroShock Ustası', en: 'ZeroShock Master', ru: 'Мастер ZeroShock' },
    tagline: {
      az: 'Mədəni şok yaşamayan əsl dünya vətəndaşı.',
      en: 'A true global citizen who feels at home anywhere.',
      ru: 'Настоящий гражданин мира, чувствующий себя как дома везде.',
    },
    howToEarn: {
      az: '5+ ölkə səyahət tarixçəsi, 5+ yadda saxlanılan məkan və 2+ marşrut toplayın.',
      en: 'Reach 5+ countries in travel history, 5+ saved places, and 2+ saved routes.',
      ru: 'Соберите 5+ стран в истории, 5+ сохранённых мест и 2+ маршрута.',
    },
    evaluate: (ctx) => ({
      current:
        Math.min(5, ctx.travelHistoryCount) +
        Math.min(5, ctx.savedRestaurants) +
        Math.min(2, ctx.savedRoutes),
      target: 12,
      unlocked: ctx.travelHistoryCount >= 5 && ctx.savedRestaurants >= 5 && ctx.savedRoutes >= 2,
    }),
  },
];

export function evaluateAllBadges(ctx: BadgeContext): { badge: BadgeDef; progress: BadgeProgress }[] {
  return BADGE_DEFS.map((badge) => ({
    badge,
    progress: badge.evaluate(ctx),
  }));
}

export type TravelerInterestId =
  | 'cuisine'
  | 'culture'
  | 'music'
  | 'fashion'
  | 'architecture'
  | 'nature'
  | 'local_cafes'
  | 'photography';

export const TRAVELER_INTERESTS: { id: TravelerInterestId; label: L }[] = [
  { id: 'cuisine', label: { az: 'Yerli mətbəx', en: 'Local food', ru: 'Местная кухня' } },
  { id: 'culture', label: { az: 'Mədəniyyət', en: 'Culture', ru: 'Культура' } },
  { id: 'music', label: { az: 'Musiqi & səhnə', en: 'Music & live', ru: 'Музыка и сцена' } },
  { id: 'fashion', label: { az: 'Geyim & dizayn', en: 'Fashion & craft', ru: 'Мода и ремёсла' } },
  { id: 'architecture', label: { az: 'Memarlıq', en: 'Architecture', ru: 'Архитектура' } },
  { id: 'nature', label: { az: 'Təbiət & parklar', en: 'Nature & parks', ru: 'Природа и парки' } },
  { id: 'local_cafes', label: { az: 'Gizli kafelər', en: 'Hidden cafés', ru: 'Уютные кафе' } },
  { id: 'photography', label: { az: 'Fotoqrafiya', en: 'Photography', ru: 'Фотография' } },
];

export type TravelStamp = {
  iso2: string;
  year: string;
};

export type PublicTravelerProfile = {
  id?: string;
  username: string;
  fullName: string;
  bio: string;
  interests: string[];
  bannerColor: BannerColor;
  avatarUrl?: string | null;
  showTravelHistory: boolean;
  travelHistory: TravelStamp[];
  unlockedBadges: BadgeId[];
  followersCount: number;
  followingCount: number;
  /** Only approved followers can follow; history and badges are hidden from others. */
  isPrivate?: boolean;
  isOwner?: boolean;
};
