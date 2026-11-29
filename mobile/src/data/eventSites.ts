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
};
