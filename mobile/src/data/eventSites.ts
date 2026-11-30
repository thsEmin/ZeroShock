// Official pages of the events in ./events: the event's own site, its organiser's or its venue's.
// Events without a page of their own (street festivals, public holidays) are not listed.
const grandPalais = 'https://www.grandpalais.fr/en/program';
const thyssen = 'https://www.museothyssen.org/en/exhibitions';
const ncpa = 'https://en.chncpa.org/';
const arena = 'https://www.movistararena.es/';
const vatican = 'https://www.vatican.va/content/vatican/en.html';
const sensoji = 'https://www.senso-ji.jp/';

export const eventSites: Record<string, string> = {
  e1: sensoji, e3: 'https://www.marunouchi.com/',
  'JP-x3': 'https://www.meijijingu.or.jp/', 'JP-x4': 'https://www.kunaicho.go.jp/', 'JP-x5': sensoji,
  'JP-x7': 'https://asakusajinja.jp/', 'JP-x8': 'https://www.sumidagawa-hanabi.com/', 'JP-x9': 'https://tgs.cesa.or.jp/',
  'JP-p1': 'https://www.anime-japan.jp/', 'JP-p3': 'https://www.kandamyoujin.or.jp/',
  'JP-r1': 'https://www.jumpfesta.com/', 'JP-r2': 'https://tokyocomiccon.jp/', 'JP-r3': 'https://www.tokyo-dome.co.jp/dome/event/schedule.html',
  'JP-r4': 'https://shozokan.nich.go.jp/', 'JP-r5': 'https://www.nezu-muse.or.jp/', 'JP-r6': 'https://www.comiket.co.jp/',

  'CN-x5': 'https://www.bjiff.com/', 'CN-r1': 'https://ucca.org.cn/en/exhibitions/', 'CN-r2': ncpa, 'CN-r3': ncpa,

  'FR-x2': 'https://parisladefense.com/', 'FR-x5': 'https://www.rolandgarros.com/', 'FR-x6': 'https://fetedelamusique.culture.gouv.fr/',
  'FR-x9': 'https://journeesdupatrimoine.culture.gouv.fr/', 'FR-p1': 'https://www.fhcm.paris/', 'FR-p2': 'https://www.paris.fr/nuit-blanche',
  'FR-r1': grandPalais, 'FR-r2': grandPalais, 'FR-r3': grandPalais, 'FR-r4': grandPalais,
  'FR-r5': 'https://www.musee-orsay.fr/en/whats-on/exhibitions', 'FR-r6': 'https://www.petitpalais.paris.fr/', 'FR-r7': 'https://www.accorarena.com/',

  'ES-x7': 'https://www.madridorgullo.com/', 'ES-x8': 'https://www.veranosdelavilla.com/',
  'ES-r1': thyssen, 'ES-r2': thyssen, 'ES-r3': thyssen, 'ES-r4': 'https://www.museodelprado.es/', 'ES-r5': arena, 'ES-r6': arena,

  'IT-x1': vatican, 'IT-x3': vatican, 'IT-x6': vatican, 'IT-x9': 'https://www.romacinemafest.it/',
  'IT-r1': 'https://www.mostrepalazzobonaparte.it/', 'IT-r2': 'https://www.scuderiequirinale.it/',
  'IT-r3': 'https://www.museodiroma.it/', 'IT-r4': 'https://www.operaroma.it/en/',

  'TR-x6': 'https://film.iksv.org/', 'TR-x8': 'https://caz.iksv.org/', 'TR-p2': 'https://tiyatro.iksv.org/',
  'TR-r1': 'https://www.peramuseum.org/', 'TR-r2': 'https://www.sakipsabancimuzesi.org/en', 'TR-r3': 'https://www.arter.org.tr/',
  'TR-r4': 'https://akmistanbul.gov.tr/tr/etkinlikler', 'TR-r5': 'https://muzik.iksv.org/', 'TR-r6': 'https://bienal.iksv.org/',

  'AZ-x5': 'https://www.un.org/en/observances/international-day-of-nowruz',
  'AZ-x8': 'https://www.bakucitycircuit.com',
  'AZ-x9': 'https://www.bakujazzfestival.com',

  'AE-x2': 'https://www.visitdubai.com/en/whats-on/dubai-shopping-festival',
  'AE-x6': 'https://www.artdubai.ae',
  'AE-x7': 'https://www.visitdubai.com',

  'GB-x7': 'https://www.wimbledon.com/',
  'GB-x8': 'https://www.rbkc.gov.uk/notting-hill-carnival',
  'US-x8': 'https://www.usopen.org',
  'US-x10': 'https://www.macys.com',

  'TH-x7': 'https://www.thailandnow.in.th/',
  'TH-x9': 'https://www.tatnews.org/',
  'EG-x3': 'https://www.cairobookfair.org.eg/',
  'EG-x9': 'https://www.ciff.org.eg/',
  'MX-x8': 'https://mexicocity.cdmx.gob.mx/',
  'MA-x2': 'https://marrakech-festival.com/',
  'CA-x9': 'https://www.tiff.net/',

  'TN-x1': 'https://festivaldecarthage.tn',
  'CU-x1': 'https://jazzcuba.com',
  'BR-x1': 'https://carnaval.rio',
  'BR-x4': 'https://rockinrio.com.br',
  'AR-x1': 'https://tangoba.org',
  'AR-x2': 'https://cosquin.gob.ar',
  'PE-x1': 'https://www.peru.travel',
  'CO-x1': 'https://www.carnavaldebarranquilla.org',
  'CO-x2': 'https://www.feriadelasfloresmedellin.gov.co',
  'CL-x1': 'https://festivalvinadelmar.com',
  'CL-x2': 'https://www.munivina.cl',
  'AU-x1': 'https://www.vividsydney.com',
  'AU-x4': 'https://www.comedyfestival.com.au',
  'NZ-x1': 'https://www.matarikifestival.org.nz',
  'NZ-x2': 'https://www.aucklandnz.com/pasifika',
  'PG-x1': 'https://www.papuanewguinea.travel',
  'WS-x1': 'https://www.samoa.travel',
};
