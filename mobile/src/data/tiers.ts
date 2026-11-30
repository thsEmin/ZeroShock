// How strongly the base and extra sights are recommended. Places not listed use the default of their list.
// Places in ./routeSpots carry their tier themselves.
import type { Tier } from './tokyo';

/** The first visit to the city is not complete without these. */
const mustSee: Record<string, string> = {
  FR: 'eiffel louvre notredame sacrecoeur arc orsay',
  ES: 'prado palace retiro plazamayor',
  IT: 'colosseum vatican trevi pantheon stpeter forum',
  TR: 'hagiasophia bluemosque topkapi bazaar galata cistern',
  GB: 'britishmuseum tower westminster bigben buckingham towerbridge',
  CN: 'forbidden greatwall heaven tiananmen summerpalace',
  AZ: 'icherisheher maidentower heydaraliyev',
  JP: 'senso meiji shibuya',
  TH: 'grandpalace watpho watarun',
  AE: 'burj mall future',
  EG: 'pyramids gem khalili',
  MA: 'jemaa bahia majorelle',
  ZA: 'tablemountain waterfront',
  TN: 'medina carthage sidibousaid',
  KE: 'nationalpark giraffe',
  US: 'liberty centralpark empirestate timessquare met',
  CA: 'cntower rom',
  MX: 'zocalo anthropology teotihuacan',
  CU: 'malecon capitolio',
  DO: 'zona alcazar',
  BR: 'christ sugarloaf copacabana',
  AR: 'plazamayo recoleta caminito',
  PE: 'plaza larco',
  CO: 'gold monserrate',
  CL: 'sancristobal plaza',
  AU: 'opera bridge bondi',
  NZ: 'skytower museum',
  FJ: 'museum colo',
  PG: 'museum naturepark',
  WS: 'stevenson piula',
};

/** Extra sights worth more than the default "more to explore". */
const recommended: Record<string, string> = {
  FR: 'saintechapelle invalides tuileries pantheonparis vosges',
  ES: 'thyssen sol granvia sanmiguel debod bernabeu cibeles',
  IT: 'spanishsteps navona santangelo trastevere capitoline maggiore',
  TR: 'suleymaniye spicebazaar dolmabahce istiklal ortakoy maidenstower',
  GB: 'stpauls nhm tatemodern borough camden',
  CN: 'beihai hutong 798 birdsnest nationalmuseum niujie',
  AZ: 'flametowers highlandpark carpetmuseum gobustan ateshgah',
  AE: 'frame goldsouk palm marina burjalarab',
  US: 'topoftherock brooklynbridge highline moma grandcentral',
  JP: 'asakusa tokyotower teamlab ueno shinjukugyoen',
  TH: 'chatuchak chinatown khaosan lumpini',
  EG: 'egyptianmuseum citadel nilefelucca saqqara',
  MX: 'chapultepec frida bellasartes templomayor xochimilco',
  MA: 'koutoubia saadian badi souks ysl',
  CA: 'stlawrence distillery ago islands casaloma',
  ZA: 'kirstenbosch bokaap robbenisland capepoint',
  TN: 'bardo zitouna eljem antoninebaths',
  KE: 'sheldrick museum blixen karura bomas',
  CU: 'revolution castillomorro plazavieja granteatro',
  DO: 'cathedral tresojos fortalezaozama',
  BR: 'selaron amanha maracana ipanema',
  AR: 'malba palermo teatrocolon puentemujer',
  PE: 'sanfrancisco pucllana barranco circuitoagua',
  CO: 'bolivar botero candelaria zipaquira',
  CL: 'moneda santalucia skycostanera bellavista',
  AU: 'botanic artgallery therocks manlybeach',
  NZ: 'domain eden devonport waiheke',
  FJ: 'thurston portdenarau sleepinggiant',
  PG: 'parliamenthaus varirata',
  WS: 'stevensonmuseum tosua',
};

const index = (m: Record<string, string>) => new Set(Object.entries(m).flatMap(([c, ids]) => ids.split(' ').map((id) => `${c}-${id}`)));
const must = index(mustSee);
const rec = index(recommended);

export const tierOf = (country: string, id: string, fallback: Tier): Tier =>
  must.has(`${country}-${id}`) ? 1 : rec.has(`${country}-${id}`) ? 2 : fallback;
