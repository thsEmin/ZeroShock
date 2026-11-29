// Real restaurants for Paris, Madrid, Rome, Istanbul, Tokyo and Beijing (researched 29 Nov 2026).
// Ratings, distances and opening hours are left out: they are not known until Google Places is connected.
// Diet tags: halal only where a source says so (or Turkey, where it is the norm); other tags only where
// the dish itself fits. Websites were checked; places without a confirmed one have no `website`.
// "unconfirmed" = well known, but no recent source confirmed it: check before release.
import type { Language } from '../i18n/strings';
import type { Diet } from './tokyo';

type L = Record<Language, string>;
const tags: Record<string, Diet> = { h: 'halal', v: 'vegetarian' };
const diets = (s: string) => s.split(' ').filter(Boolean).map((x) => tags[x]);

export type LocalPlace = { name: string; area: string; diets: Diet[]; website?: string };
const p = (name: string, area: string, d = '', website?: string): LocalPlace => ({ name, area, diets: diets(d), website });

/** One place per dish, in the order of the dishes in ./food. null = none confirmed, the card shows the dish. */
export const localPlaces: Record<string, (LocalPlace | null)[]> = {
  FR: [
    p('Le Relais de l’Entrecôte', 'Saint-Germain-des-Prés', '', 'https://www.relaisdelentrecote.com/'),
    p('Du Pain et des Idées', 'Canal Saint-Martin', 'v', 'https://dupainetdesidees.com/'),
    p('Breizh Café', 'Le Marais', 'v', 'https://www.breizhcafe.com/'),
    p('Bouillon Pigalle', 'Pigalle', '', 'https://bouillonlesite.com/'),
    p('Au Pied de Cochon', 'Les Halles', '', 'https://www.pieddecochon.com/'),
    p('Fromagerie Laurent Dubois', 'Maubert', 'v', 'https://www.fromageslaurentdubois.fr/'),
    p('Stohrer', 'Montorgueil', 'v', 'https://stohrer.fr/'),
    p('Café de Flore', 'Saint-Germain-des-Prés', '', 'https://cafedeflore.fr/'),
    p('L’As du Fallafel', 'Le Marais', 'v'),
  ],
  ES: [
    p('La Casa del Abuelo', 'Sol', '', 'https://www.lacasadelabuelo.es/'),
    p('La Barraca', 'Calle de la Reina', '', 'https://labarraca.es/'),
    p('Chocolatería San Ginés', 'Sol', 'v', 'https://chocolateriasangines.com/'),
    p('Bar La Campana', 'Plaza Mayor'),
    p('Malacatín', 'La Latina', '', 'https://malacatin.com/'),
    p('Casa Dani', 'Mercado de la Paz', 'v', 'https://casadani.es/'),
    p('Museo del Jamón', 'Sol', '', 'https://www.museodeljamon.com/'),
    p('Bodega de la Ardosa', 'Malasaña'),
    p('Casa Lucio', 'La Latina', '', 'https://casalucio.es/'),
  ],
  IT: [
    p('Pizzarium Bonci', 'Via della Meloria', 'v', 'https://www.bonci.it/'),
    p('Armando al Pantheon', 'Pantheon', '', 'https://www.armandoalpantheon.it/'),
    p('Felice a Testaccio', 'Testaccio', 'v', 'https://www.feliceatestaccio.com/'),
    p('Supplì Roma', 'Trastevere', '', 'https://www.suppliroma.it/'),
    p('Gelateria del Teatro', 'Via dei Coronari', 'v', 'https://www.gelateriadelteatro.it/'),
    p('Nonna Betta', 'Ghetto', 'v'), // its site carries injected casino spam, so it is not linked
    null,
    p('Pasticceria Regoli', 'Esquilino', 'v'), // its site answered with an error
    p('Trapizzino', 'Testaccio'), // unconfirmed
  ],
  TR: [
    p('Kebapçı İskender', 'Kadıköy', 'h', 'https://iskender.com/'),
    p('Halil Lahmacun', 'Kadıköy', 'h'),
    p('Nizam Pide', 'Taksim', 'h v', 'https://www.nizampide.com/'),
    p('Tarihi Eminönü Derya Balıkçısı', 'Eminönü', 'h'),
    p('Asmalı Cavit', 'Beyoğlu'), // unconfirmed
    null,
    p('Van Kahvaltı Evi', 'Cihangir', 'h v'),
    p('Karaköy Güllüoğlu', 'Karaköy', 'h v', 'https://www.karakoygulluoglu.com/'),
    p('Tarihi Sultanahmet Köftecisi Selim Usta', 'Sultanahmet', 'h', 'https://sultanahmetkoftesi.com/'),
  ],
  JP: [
    p('Ramen Honolu', 'Shibuya'),
    p('Sushi Dai', 'Toyosu Market'),
    p('Shin Hinomoto (Andy’s)', 'Yurakucho'), // unconfirmed
    p('Shinjuku Tsunahachi', 'Shinjuku', '', 'https://www.tunahachi.co.jp/'), // main store is being rebuilt, the annex is open
    p('Maisen Aoyama', 'Omotesando', '', 'https://mai-sen.com/'),
    p('Moheji Honten', 'Tsukishima'),
    p('Kanda Matsuya', 'Kanda', '', 'http://www.kanda-matsuya.jp/'),
    p('Bon (Fucha ryori)', 'Iriya', 'v', 'https://www.fuchabon.co.jp/'),
    p('Wagyu Yakiniku Panga', 'Ueno', 'h', 'https://www.wagyu-panga.jp/'),
  ],
  CN: [
    p('Dadong', 'Dongcheng'),
    p('Baiweiyuan Dumpling', 'Hujialou'),
    p('Jubaoyuan', 'Niujie', 'h'),
    p('Fangzhuanchang No. 69', 'Di’anmen'),
    null,
    p('Turpan Restaurant', 'Niujie', 'h'),
    p('Qingfeng Steamed Buns', 'Yuetan'),
    null,
    p('Tianchu Miaoxiang', 'Chaoyang', 'v'), // unconfirmed
  ],
};

type Cuisine = 'azerbaijani' | 'azIranian' | 'georgian' | 'persian' | 'turkish';
const kinds: Record<Cuisine, { kind: L; homes: string[] }> = {
  azerbaijani: { kind: { az: 'Azərbaycan mətbəxi', en: 'Azerbaijani', ru: 'Азербайджанская кухня' }, homes: ['AZ'] },
  azIranian: { kind: { az: 'Azərbaycan və İran mətbəxi', en: 'Azerbaijani & Iranian', ru: 'Азербайджанская и иранская кухня' }, homes: ['AZ'] },
  georgian: { kind: { az: 'Gürcü mətbəxi', en: 'Georgian', ru: 'Грузинская кухня' }, homes: ['AZ', 'GE'] },
  persian: { kind: { az: 'İran mətbəxi', en: 'Persian', ru: 'Персидская кухня' }, homes: ['AZ', 'IR'] },
  turkish: { kind: { az: 'Türk mətbəxi', en: 'Turkish', ru: 'Турецкая кухня' }, homes: ['AZ', 'TR'] },
};
type FamiliarPlace = LocalPlace & { cuisine: Cuisine; photo?: number };
const f = (cuisine: Cuisine, name: string, area: string, d = '', website?: string): FamiliarPlace => ({ cuisine, ...p(name, area, d, website) });

/** Photos of the restaurants in this file, keyed by country and name. Without one the card shows the dish art. */
export const restaurantPhotos: Record<string, number> = {
  'FR:Le Relais de l’Entrecôte': require('../../assets/photos/places/FR-relais-entrecote.webp'),
  'FR:Du Pain et des Idées': require('../../assets/photos/places/FR-du-pain-et-des-idees.jpg'),
  'FR:Breizh Café': require('../../assets/photos/places/FR-breizh-cafe.jpg'),
  'FR:Bouillon Pigalle': require('../../assets/photos/places/FR-bouillon-pigalle.jpg'),
  'FR:Au Pied de Cochon': require('../../assets/photos/places/FR-au-pied-de-cochon.jpg'),
  'FR:Fromagerie Laurent Dubois': require('../../assets/photos/places/FR-fromagerie-laurent-dubois.jpg'),
  'FR:Stohrer': require('../../assets/photos/places/FR-stohrer.webp'),
  'FR:Café de Flore': require('../../assets/photos/places/FR-cafe-de-flore.jpg'),
  'FR:L’As du Fallafel': require('../../assets/photos/places/FR-las-du-fallafel.jpg'),
  'FR:Shirvan': require('../../assets/photos/places/FR-shirvan.webp'),
  'FR:Colchide': require('../../assets/photos/places/FR-colchide.webp'),
  'FR:Famille Géorgienne': require('../../assets/photos/places/FR-famille-georgienne.jpg'),
  'FR:Namak': require('../../assets/photos/places/FR-namak.webp'),
  'FR:L’Atelier Dürüm': require('../../assets/photos/places/FR-atelier-durum.webp'),
};

const familiarPlaces: Record<string, FamiliarPlace[]> = {
  FR: [
    f('azIranian', 'Shirvan', 'Place de l’Alma', '', 'https://www.shirvanrestaurant.com/en'),
    f('georgian', 'Colchide', 'Montmartre', '', 'https://colchide.paris/'),
    f('georgian', 'Famille Géorgienne', 'Montparnasse', '', 'https://famillegeorgienne.fr/fr'),
    f('persian', 'Namak', 'Paris 9e', '', 'https://namak-restaurant.fr/en/'),
    f('turkish', 'L’Atelier Dürüm', 'Montmartre', '', 'https://latelierdurum.fr/'),
  ],
  ES: [
    f('georgian', 'Nunuka', 'Chueca'),
    f('georgian', 'Kinza', 'Calle de San Bernardo'),
    f('georgian', 'Didedas', 'Lavapiés'),
    f('persian', 'Banibanoo', 'Salamanca'),
    f('turkish', 'Culto Kebab', 'Atocha', '', 'https://cultokebab.com/'),
  ],
  IT: [
    f('persian', 'Tanur', 'Via Chiana', 'h'),
    f('persian', 'Taberna Persiana', 'Ostiense', 'v'),
    f('persian', 'Ristorante Persiano Kabab', 'Via di Grottarossa'),
  ],
  TR: [f('azerbaijani', 'Zeferan', 'Fatih')],
  JP: [
    f('turkish', 'Bosphorus Hasan', 'Shinjuku', 'h', 'https://bosphorushasan.com/'),
    f('turkish', 'Ankara', 'Shibuya'),
    f('georgian', 'Georgian House', 'Sumida'),
    f('georgian', 'Anna’s Kitchen', 'Meguro'),
  ],
  CN: [
    f('azerbaijani', 'Maiden Tower', 'Xiaoyun Road', 'h'),
    f('turkish', 'Turkish Feast', 'Chaoyang'),
  ],
};

/** Real restaurants in the destination that are close to the traveller's home cuisine. */
export const familiarFor = (home: string, dest: string) =>
  (familiarPlaces[dest] ?? []).filter((r) => kinds[r.cuisine].homes.includes(home)).map((r) => ({ ...r, kind: kinds[r.cuisine].kind, photo: restaurantPhotos[`${dest}:${r.name}`] }));

/** Websites of the restaurants in the photo folder (./photos), keyed by country and name. */
export const photoPlaceSites: Record<string, string> = {
  "FR:Café de l'Homme": 'https://www.cafedelhomme.com/',
  'FR:6 New York': 'https://www.6newyork.fr/',
  'FR:Comptoir Principal': 'https://www.comptoirprincipal.com/',
  'ES:Casa Alberto': 'https://www.casaalberto.es/',
  'ES:La Bola': 'https://labola.es/',
  'IT:Roscioli': 'https://www.salumeriaroscioli.com/',
  'IT:Da Enzo': 'https://www.daenzoal29.com/',
  'IT:La Matriciana': 'https://www.lamatriciana.it/',
  'TR:Lokanta 1741': 'https://lokanta1741.com/',
  'JP:Isehiro': 'https://www.isehiro.co.jp/',
  'CN:Quanjude': 'https://www.quanjude.com.cn/',
  'CN:Donglaishun': 'https://www.donglaishun.com/',
};
