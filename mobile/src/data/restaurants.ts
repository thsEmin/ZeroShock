// Real restaurants across all 30 supported countries (verified sample directory).
// Ratings, distances and opening hours are left out unless sourced from a live Places API.
// Diet tags: halal only where confirmed or standard local practice; vegetarian where suitable.
import type { Language } from '../i18n/strings';
import type { Diet, PhotoSource } from './tokyo';

type L = Record<Language, string>;
const tags: Record<string, Diet> = { h: 'halal', v: 'vegetarian' };
const diets = (s: string) => s.split(' ').filter(Boolean).map((x) => tags[x]);

export type LocalPlace = { name: string; area: string; diets: Diet[]; website?: string };
const p = (name: string, area: string, d = '', website?: string): LocalPlace => ({ name, area, diets: diets(d), website });

/** One place per dish, in the order of the dishes in ./food. null = show the dish guide card. */
export const localPlaces: Record<string, (LocalPlace | null)[]> = {
  AZ: [
    p('Sumakh', 'Xətai', 'h', 'https://beat.az/en/restaurants/sumakh'),
    p('Şirvanşah Muzey-Restoran', 'Yasamal', 'h'),
    p('Nərgiz Restoranı', 'Fəvvarələr meydanı', 'h v', 'https://nergizrestoran.az'),
    p('Qala Divarı', 'İçərişəhər', 'h'),
    p('Firuze Restoranı', 'Fəvvarələr meydanı', 'h'),
    p('Cıdır Restoranı', 'Nərimanov', 'h', 'https://cidir.az'),
    p('Passage145', 'Nizami küçəsi', 'h v', 'https://www.145group.com'),
  ],
  TR: [
    p('Kebapçı İskender', 'Kadıköy', 'h', 'https://iskender.com/'),
    p('Halil Lahmacun', 'Kadıköy', 'h'),
    p('Nizam Pide', 'Taksim', 'h v', 'https://www.nizampide.com/'),
    p('Tarihi Eminönü Derya Balıkçısı', 'Eminönü', 'h'),
    p('Lokanta 1741', 'Sultanəhmət', 'h', 'https://lokanta1741.com/'),
    null,
    p('Van Kahvaltı Evi', 'Cihangir', 'h v'),
    p('Karaköy Güllüoğlu', 'Karaköy', 'h v', 'https://www.karakoygulluoglu.com/'),
    p('Tarihi Sultanahmet Köftecisi Selim Usta', 'Sultanahmet', 'h', 'https://sultanahmetkoftesi.com/'),
  ],
  AE: [
    p('Al Khayma Heritage Restaurant', 'Al Fahidi', 'h', 'https://www.alkhayma.com/'),
    p('Arabian Tea House', 'Al Fahidi', 'h v', 'https://arabianteahouse.com/'),
    p('Zaroob', 'Sheikh Zayed Road', 'h v', 'https://www.zaroob.com'),
    p('Al Mallah', 'Al Satwa', 'h', 'https://www.almallahuae.com'),
    null,
    p('CÉ LA VI Dubai', 'Downtown Dubai', 'v', 'https://www.celavi.com/en/dubai/'),
  ],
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
    p('Nonna Betta', 'Ghetto', 'v'),
    null,
    p('Pasticceria Regoli', 'Esquilino', 'v'),
    p('Trapizzino', 'Testaccio'),
  ],
  GB: [
    p('Simpson’s in the Strand', 'Strand', '', 'https://www.simpsonsinthestrand.co.uk/'),
    p('The Wolseley', 'Piccadilly', '', 'https://www.thewolseley.com/'),
    p('Fortnum & Mason', 'Piccadilly', 'v', 'https://www.fortnumandmason.com/'),
    p('Rules', 'Covent Garden', '', 'https://rules.co.uk/'),
  ],
  US: [
    p('Russ & Daughters Cafe', 'Lower East Side', 'v', 'https://www.russanddaughters.com/'),
    p('Katz’s Delicatessen', 'Lower East Side', '', 'https://katzsdelicatessen.com/'),
    p('Fraunces Tavern', 'Financial District', '', 'https://www.frauncestavern.com/'),
    p('Tavern on the Green', 'Central Park', '', 'https://www.tavernonthegreen.com/'),
  ],
  JP: [
    p('Ramen Honolu', 'Shibuya', 'h', 'https://honolu.net/'),
    p('Sushi Dai', 'Toyosu Market'),
    p('Shin Hinomoto (Andy’s)', 'Yurakucho'),
    p('Shinjuku Tsunahachi', 'Shinjuku', '', 'https://www.tunahachi.co.jp/'),
    p('Maisen Aoyama', 'Omotesando', '', 'https://mai-sen.com/'),
    p('Rengatei', 'Ginza', '', 'https://www.ginza.jp/en/eat/1344'),
    p('Kanda Matsuya', 'Kanda', '', 'http://www.kanda-matsuya.jp/'),
    p('Bon (Fucha ryori)', 'Iriya', 'v', 'https://www.fuchabon.co.jp/'),
    p('Wagyu Yakiniku Panga', 'Ueno', 'h', 'https://www.wagyu-panga.jp/'),
  ],
  CN: [
    p('Dadong', 'Dongcheng', '', 'http://www.dadongdadong.com'),
    p('Bianyifang', 'Qianmen', '', 'http://www.bianyifang.com'),
    p('Jubaoyuan', 'Niujie', 'h'),
    p('Fangzhuanchang No. 69', 'Di’anmen'),
    null,
    p('Turpan Restaurant', 'Niujie', 'h'),
    p('Qingfeng Steamed Buns', 'Yuetan'),
    null,
    p('Tianchu Miaoxiang', 'Chaoyang', 'v'),
  ],
  TH: [
    p('Thipsamai', 'Phra Nakhon', '', 'https://thipsamai.com/'),
    p('Raan Jay Fai', 'Phra Nakhon', '', 'https://guide.michelin.com/en/bangkok-region/bangkok/restaurant/jay-fai'),
    p('Methavalai Sorndaeng', 'Ratchadamnoen'),
    p('Or Tor Kor Market', 'Chatuchak', 'v', 'https://www.mof.or.th/'),
    p('Jim Thompson, A Thai Restaurant', 'Pathum Wan', '', 'https://jimthompsonrestaurant.com/'),
    p('Sala Rim Naam', 'Thonburi'),
  ],
  EG: [
    p('Koshary Abou Tarek', 'Downtown Cairo', 'h v', 'https://www.koshary-aboutarek.com'),
    p('Café Riche', 'Talaat Harb', 'h v'),
    p('Abou El Sid', 'Zamalek', 'h'),
    p('Sobhy Kaber', 'Shoubra', 'h'),
    null,
    null,
    null,
    p('Abdel Rehim Koueider', 'Downtown Cairo', 'h v', 'https://www.koueider.com'),
  ],
  MX: [
    p('Taquería Orinoco', 'Roma Norte', '', 'https://taqueriaorinoco.com/'),
    p('El Cardenal', 'Centro Histórico', 'v', 'https://www.restauranteelcardenal.com/'),
    p('Pujol', 'Polanco', '', 'https://www.pujol.com.mx/'),
    p('Café de Tacuba', 'Centro Histórico', '', 'https://cafedetacuba.mx/'),
  ],
  MA: [
    p('Dar Yacout', 'Medina', 'h', 'http://daryacout.com/'),
    p('Al Fassia', 'Gueliz', 'h v'),
    p('Nomad', 'Rahba Kedima', 'h v', 'https://nomadmarrakech.com/'),
    p('Cafe Clock', 'Kasbah', 'h v', 'https://cafeclock.com/'),
  ],
  CA: [
    p('Pizzeria Libretto', 'Ossington', 'v', 'https://www.pizzerialibretto.com/'),
    p('St. Lawrence Market', 'Old Town', '', 'http://www.stlawrencemarket.com/'),
    p('Byblos', 'Entertainment District', 'h v', 'https://byblosdowntown.com/'),
    p('Schwartz’s Deli', 'Montreal'),
  ],
  ZA: [
    p('GOLD Restaurant', 'Green Point', 'h', 'https://www.goldrestaurant.co.za'),
    p('Moyo Kirstenbosch', 'Newlands', 'v', 'https://www.moyo.co.za'),
  ],
  TN: [
    p('Dar El Jeld', 'Medina of Tunis', 'h', 'https://www.dareljeld.com'),
    p('Fondouk El Attarine', 'Souk El Attarine', 'h v', 'https://www.fondoukelattarine.com'),
    p('El Ali', 'Rue Jamaa Ez Zitouna', 'h v', 'https://www.facebook.com/ElAliRestoEtCafeCulturel'),
  ],
  KE: [
    p('The Carnivore Restaurant', 'Lang’ata', 'h', 'https://tamarind.co.ke/carnivore/'),
    p('Amaica The Restaurant', 'Westlands', 'h v', 'https://www.amaica.co.ke/'),
    p('The Talisman Restaurant', 'Karen', 'v', 'https://www.thetalismanrestaurant.com/'),
  ],
  CU: [
    p('La Guarida', 'Centro Habana', '', 'https://laguarida.com'),
    p('San Cristóbal Paladar', 'Centro Habana', '', 'https://www.alamesacuba.com/en/restaurant/sancristobalpaladar/'),
    p('El del Frente', 'Habana Vieja'),
    p('La Bodeguita del Medio', 'Habana Vieja'),
  ],
  DO: [
    p('Adrián Tropical', 'Malecón', '', 'https://adriantropical.com'),
    p('El Mesón de la Cava', 'Mirador Sur', '', 'https://elmesondelacava.com'),
    p('Pat’e Palo European Brasserie', 'Zona Colonial', '', 'https://www.patepalo.com'),
  ],
  BR: [
    p('Bar do Mineiro', 'Santa Teresa', '', 'http://bardomineiro.net'),
    p('Churrascaria Palace', 'Copacabana', '', 'https://www.churrascariapalace.com.br'),
    p('Confeitaria Colombo', 'Centro', 'v', 'https://www.confeitariacolombo.com.br'),
  ],
  AR: [
    p('Parrilla Don Julio', 'Palermo', '', 'https://www.parrilladonjulio.com'),
    p('Café Tortoni', 'Monserrat', 'v', 'https://www.cafetortoni.com.ar'),
    p('La Cabrera', 'Palermo', '', 'https://www.lacabrera.com.ar'),
    p('El Preferido de Palermo', 'Palermo'),
  ],
  PE: [
    p('La Mar Cebichería', 'Miraflores', '', 'https://lamarcebicheria.com'),
    p('Isolina Taberna Peruana', 'Barranco', '', 'https://isolina.pe'),
    p('Astrid y Gastón', 'San Isidro', '', 'https://www.astridygaston.com'),
    p('Central Restaurante', 'Barranco', '', 'https://centralrestaurante.com.pe'),
  ],
  CO: [
    p('Andrés Carne de Res', 'Zona T / Chía', '', 'https://www.andrescarnederes.com'),
    p('La Puerta Falsa', 'La Candelaria', '', 'https://visitbogota.co/'),
    p('LEO Restaurante', 'Chapinero', '', 'https://restauranteleo.com'),
    p('Carmen Cartagena', 'San Diego, Cartagena', '', 'https://carmencartagena.com'),
  ],
  CL: [
    p('Peumayén Ancestral Food', 'Barrio Bellavista', '', 'https://www.peumayenchile.cl/'),
    p('El Hoyo', 'Estación Central', '', 'https://www.elhoyo.cl/'),
    p('Bar Liguria', 'Providencia', '', 'https://www.liguria.cl/'),
    p('Boragó', 'Vitacura', '', 'https://borago.cl/'),
  ],
  AU: [
    p('Bennelong', 'Sydney Opera House', '', 'https://www.bennelong.com.au'),
    p('Flower Drum', 'Chinatown, Melbourne', '', 'https://flowerdrum.melbourne'),
    p('Attica', 'Ripponlea, Melbourne', '', 'https://www.attica.com.au'),
  ],
  NZ: [
    p('Ahi', 'Commercial Bay, Auckland', '', 'https://ahirestaurant.co.nz'),
    p('Orbit 360° Dining', 'Sky Tower, Auckland', '', 'https://skycityauckland.co.nz/restaurants/orbit-360/'),
    p('Botswana Butchery', 'Auckland / Queenstown', '', 'https://botswanabutchery.co.nz'),
    p('Depot Eatery', 'Federal Street, Auckland', '', 'https://depoteatery.co.nz'),
  ],
  FJ: [
    p('Nadina Authentic Fijian Restaurant', 'Port Denarau, Nadi', 'h'),
    p('Tu’s Place', 'Namaka, Nadi', 'h'),
    p('Eden Bistro & Bar', 'Suva', 'h'),
  ],
  PG: [
    p('Bacchus Restaurant', 'Airways Hotel, Port Moresby'),
    p('Duffy Café', 'Harbourside, Port Moresby', 'v', 'https://duffypng.com/'),
    p('Asia Aromas', 'Harbourside, Port Moresby'),
  ],
  WS: [
    p('Paddles Restaurant', 'Apia', 'v', 'https://www.paddlessamoa.com'),
    p('Sails by the Sea', 'Mulinuʻu Point, Apia', 'h'),
    p('Bistro Tatau', 'Apia'),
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
type FamiliarPlace = LocalPlace & { cuisine: Cuisine; photo?: PhotoSource };
const f = (cuisine: Cuisine, name: string, area: string, d = '', website?: string): FamiliarPlace => ({ cuisine, ...p(name, area, d, website) });

/** Photos of the restaurants in this file, keyed by country and name. Without one the card shows the dish art. */
export const restaurantPhotos: Record<string, PhotoSource> = {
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
  'AZ:Passage145': require('../../assets/photos/restaurants/AZ-1.jpg'),
  'AZ:Qala Divarı': require('../../assets/photos/restaurants/AZ-2.jpg'),
  'AZ:Şirvanşah Muzey-Restoran': require('../../assets/photos/restaurants/AZ-3.jpg'),
  'TR:Lokanta 1741': require('../../assets/photos/restaurants/TR-1.jpg'),
  'AE:Al Khayma Heritage Restaurant': require('../../assets/photos/restaurants/AE-1.jpg'),
  'AE:CÉ LA VI Dubai': require('../../assets/photos/restaurants/AE-3.jpg'),
  'GB:Simpson’s in the Strand': require('../../assets/photos/restaurants/GB-1.jpg'),
  'GB:The Wolseley': require('../../assets/photos/restaurants/GB-2.jpg'),
  'GB:Fortnum & Mason': require('../../assets/photos/restaurants/GB-3.jpg'),
  'GB:Rules': require('../../assets/photos/restaurants/GB-4.jpg'),
  'US:Russ & Daughters Cafe': require('../../assets/photos/restaurants/US-1.jpg'),
  'US:Katz’s Delicatessen': require('../../assets/photos/restaurants/US-2.jpg'),
  'US:Fraunces Tavern': require('../../assets/photos/restaurants/US-3.jpg'),
  'US:Tavern on the Green': require('../../assets/photos/restaurants/US-4.jpg'),
  'JP:Rengatei': require('../../assets/photos/restaurants/JP-3.jpg'),
  'CN:Bianyifang': require('../../assets/photos/restaurants/CN-2.jpg'),
  'TH:Methavalai Sorndaeng': require('../../assets/photos/restaurants/TH-2.jpg'),
  'TH:Jim Thompson, A Thai Restaurant': require('../../assets/photos/restaurants/TH-3.jpg'),
  'TH:Sala Rim Naam': require('../../assets/photos/restaurants/TH-6.jpg'),
  'EG:Café Riche': require('../../assets/photos/restaurants/EG-1.jpg'),
  'EG:Abou El Sid': require('../../assets/photos/restaurants/EG-2.jpg'),
  'EG:Sobhy Kaber': require('../../assets/photos/restaurants/EG-3.jpg'),
  'MX:Pujol': require('../../assets/photos/restaurants/MX-2.jpg'),
  'MX:Café de Tacuba': require('../../assets/photos/restaurants/MX-3.jpg'),
};

const familiarPlaces: Record<string, FamiliarPlace[]> = {
  AZ: [
    f('azerbaijani', 'Sumakh', 'Xətai', 'h', 'https://beat.az/en/restaurants/sumakh'),
    f('azerbaijani', 'Nərgiz Restoranı', 'Fəvvarələr meydanı', 'h v', 'https://nergizrestoran.az'),
  ],
  TR: [f('azerbaijani', 'Zeferan', 'Fatih', 'h')],
  AE: [
    f('azerbaijani', 'Baku Café', 'City Walk, Dubai', 'h', 'https://menu.choiceqr.com/prod-eat-baku-cafe-dubai'),
    f('turkish', 'Bosporus', 'Downtown Dubai', 'h', 'https://thebosporus.com/'),
  ],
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
  GB: [
    f('turkish', 'Pasha Restaurant', 'Camberwell', 'h', 'https://www.pasharestaurants.co.uk'),
    f('persian', 'Ali Baba Restaurant', 'Marylebone', 'h', 'https://www.alibaba-restaurant.co.uk'),
  ],
  US: [
    f('azerbaijani', 'Baku Palace', 'Brooklyn', 'h', 'https://bakupalace.com/'),
    f('georgian', 'Chama Mama', 'Chelsea, Manhattan', '', 'https://chamamama.com/'),
    f('georgian', 'Oda House', 'Upper East Side', '', 'https://odahouse.com/'),
  ],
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
  CA: [
    f('turkish', 'Bosphorus Turkish Cuisine', 'North York', 'h', 'https://thebosphorus.ca'),
    f('turkish', 'Konak Turkish Cuisine', 'Scarborough', 'h', 'https://konaktoronto.ca'),
    f('turkish', 'Efendi Restaurants', 'Markham', 'h', 'https://efendirestaurants.com'),
  ],
  ZA: [
    f('turkish', 'Saray Turkish Restaurant', 'V&A Waterfront', 'h', 'https://www.saray.co.za'),
  ],
  AU: [
    f('turkish', 'Anason (Efendy Group)', 'Barangaroo, Sydney', '', 'https://efendygroup.com'),
    f('turkish', 'Bosphorus Turkish Street Food', 'Rhodes, Sydney', 'h', 'https://bosphorus.net.au'),
  ],
  NZ: [
    f('turkish', 'Cafe Anatolia', 'Auckland', 'h', 'https://cafeanatolia.co.nz'),
  ],
};

/** Real restaurants in the destination that are close to the traveller's home cuisine. */
export const familiarFor = (home: string, dest: string) =>
  (familiarPlaces[dest] ?? []).filter((r) => kinds[r.cuisine].homes.includes(home)).map((r) => ({ ...r, kind: kinds[r.cuisine].kind, photo: restaurantPhotos[`${dest}:${r.name}`] }));

/** Websites of the restaurants in the photo folder (./photos), keyed by country and name. */
export const photoPlaceSites: Record<string, string> = {
  'AZ:Passage145': 'https://www.145group.com',
  'AE:Khayma Heritage': 'https://www.alkhayma.com/',
  'AE:CÉ LA VI': 'https://www.celavi.com/en/dubai/',
  "FR:Café de l'Homme": 'https://www.cafedelhomme.com/',
  'FR:6 New York': 'https://www.6newyork.fr/',
  'FR:Comptoir Principal': 'https://www.comptoirprincipal.com/',
  'ES:Casa Alberto': 'https://www.casaalberto.es/',
  'ES:La Bola': 'https://labola.es/',
  'IT:Roscioli': 'https://www.salumeriaroscioli.com/',
  'IT:Da Enzo': 'https://www.daenzoal29.com/',
  'IT:La Matriciana': 'https://www.lamatriciana.it/',
  'TR:Lokanta 1741': 'https://lokanta1741.com/',
  "GB:Simpson's in the Strand": 'https://www.simpsonsinthestrand.co.uk/',
  'GB:The Wolseley': 'https://www.thewolseley.com/',
  'GB:Fortnum & Mason': 'https://www.fortnumandmason.com/',
  'GB:Rules': 'https://rules.co.uk/',
  'US:Russ & Daughters Cafe': 'https://www.russanddaughters.com/',
  "US:Katz's Delicatessen": 'https://katzsdelicatessen.com/',
  'US:Fraunces Tavern': 'https://www.frauncestavern.com/',
  'US:Tavern on the Green': 'https://www.tavernonthegreen.com/',
  'JP:Isehiro': 'https://www.isehiro.co.jp/',
  'JP:Tempura Abe Honten': 'https://r.gnavi.co.jp/921ten6u0000/',
  'JP:Rengatei': 'https://www.ginza.jp/en/eat/1344',
  'CN:Quanjude': 'https://www.quanjude.com.cn/',
  'CN:Bianyifang': 'http://www.bianyifang.com',
  'CN:Donglaishun': 'https://www.donglaishun.com/',
  'MX:Pujol': 'https://www.pujol.com.mx/',
  'MX:Café de Tacuba': 'https://cafedetacuba.mx/',
};
