// Drawn illustrations (scripts/build-art.py) for cards that have no photo.
import type { EventCategory } from './events';

export const eventArt: Record<EventCategory, number> = {
  festival: require('../../assets/art/event-festival.png'),
  concert: require('../../assets/art/event-concert.png'),
  exhibition: require('../../assets/art/event-exhibition.png'),
  holiday: require('../../assets/art/event-holiday.png'),
  city: require('../../assets/art/event-city.png'),
  sport: require('../../assets/art/event-sport.png'),
  market: require('../../assets/art/event-market.png'),
  film: require('../../assets/art/event-film.png'),
  food: require('../../assets/art/event-food.png'),
  religious: require('../../assets/art/event-religious.png'),
};

const food = {
  drink: require('../../assets/art/food-drink.png') as number,
  sweet: require('../../assets/art/food-sweet.png') as number,
  soup: require('../../assets/art/food-soup.png') as number,
  bread: require('../../assets/art/food-bread.png') as number,
  grill: require('../../assets/art/food-grill.png') as number,
  fish: require('../../assets/art/food-fish.png') as number,
  plate: require('../../assets/art/food-plate.png') as number,
};

const rules: [RegExp, keyof typeof food][] = [
  [/tea house|chai|mint tea|mate|flat white|kava|fika|hibiscus|pisco|mojito/i, 'drink'],
  [/pakhlava|baklava|luqaimat|macaron|churros|gelato|maritozzo|pudding|cheesecake|om ali|mango sticky|tarts|beaver|maple|afternoon tea|pavlova|lamington|koeksister|alfajor|brigadeiro|tres leches|malva/i, 'sweet'],
  [/soup|ramen|soba|hotpot|tom yum|noodle|harira|pozole|gazpacho|dovga|piti|molokhia|curry|cocido|sancocho|ajiaco|feijoada|cazuela|lablabi|chorba|tajine|tagine/i, 'soup'],
  [/burger|sandwich|bunny chow|empanada|meat pie|arepa|brik|chapati|casabe|humita/i, 'bread'],
  [/kebab|grill|steak|köfte|skewer|yakiniku|mechoui|roast|duck|halal cart|asado|churrasco|nyama choma|bobotie|biltong|hangi|lovo|mumu|ropa vieja|anticucho|lomo saltado|bandeja paisa|mofongo|pastel de choclo/i, 'grill'],
  [/fish|seafood|sushi|ceviche|kokoda|oka|tiradito|barramundi|prawn/i, 'fish'],
];

/** Illustration for a dish or cuisine, chosen from its English name. */
export const foodArt = (en: string): number => food[rules.find(([re]) => re.test(en))?.[1] ?? 'plate'];
