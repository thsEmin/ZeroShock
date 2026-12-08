// Varied travel photos (selfies, wider scenic views, candid cafe shots, and portraits) matched by gender to seeded Azerbaijani profiles.
import { assetUri } from '../lib/assetUri';

// The photos live in assets/avatars as image files, so they load only when shown instead of
// sitting inside the app code.
export const SEED_AVATAR_POOL = {
  f01: require('../../assets/avatars/f01.jpg'),
  m01: require('../../assets/avatars/m01.jpg'),
  f02: require('../../assets/avatars/f02.jpg'),
  m02: require('../../assets/avatars/m02.jpg'),
  f03: require('../../assets/avatars/f03.jpg'),
  m03: require('../../assets/avatars/m03.jpg'),
  f04: require('../../assets/avatars/f04.jpg'),
  m04: require('../../assets/avatars/m04.jpg'),
  f05: require('../../assets/avatars/f05.jpg'),
  m05: require('../../assets/avatars/m05.jpg'),
  f06: require('../../assets/avatars/f06.jpg'),
  m06: require('../../assets/avatars/m06.jpg'),
  f07: require('../../assets/avatars/f07.jpg'),
  m07: require('../../assets/avatars/m07.jpg'),
  f08: require('../../assets/avatars/f08.jpg'),
  m08: require('../../assets/avatars/m08.jpg'),
  f09: require('../../assets/avatars/f09.jpg'),
  m09: require('../../assets/avatars/m09.jpg'),
  f10: require('../../assets/avatars/f10.jpg'),
  m10: require('../../assets/avatars/m10.jpg'),
  f11: require('../../assets/avatars/f11.jpg'),
  m11: require('../../assets/avatars/m11.jpg'),
  f12: require('../../assets/avatars/f12.jpg'),
  m12: require('../../assets/avatars/m12.jpg'),
  f13: require('../../assets/avatars/f13.jpg'),
  m13: require('../../assets/avatars/m13.jpg'),
  f14: require('../../assets/avatars/f14.jpg'),
  m14: require('../../assets/avatars/m14.jpg'),
  f15: require('../../assets/avatars/f15.jpg'),
  m15: require('../../assets/avatars/m15.jpg'),
  f16: require('../../assets/avatars/f16.jpg'),
  m16: require('../../assets/avatars/m16.jpg'),
  f17: require('../../assets/avatars/f17.jpg'),
  m17: require('../../assets/avatars/m17.jpg'),
  f18: require('../../assets/avatars/f18.jpg'),
  m18: require('../../assets/avatars/m18.jpg'),
  f19: require('../../assets/avatars/f19.jpg'),
  m19: require('../../assets/avatars/m19.jpg'),
  f20: require('../../assets/avatars/f20.jpg'),
  m20: require('../../assets/avatars/m20.jpg'),
  f21: require('../../assets/avatars/f21.jpg'),
  m21: require('../../assets/avatars/m21.jpg'),
  f22: require('../../assets/avatars/f22.jpg'),
  m22: require('../../assets/avatars/m22.jpg'),
  f23: require('../../assets/avatars/f23.jpg'),
  m23: require('../../assets/avatars/m23.jpg'),
  f24: require('../../assets/avatars/f24.jpg'),
  m24: require('../../assets/avatars/m24.jpg'),
  f25: require('../../assets/avatars/f25.jpg'),
  m25: require('../../assets/avatars/m25.jpg'),
  f26: require('../../assets/avatars/f26.jpg'),
  m26: require('../../assets/avatars/m26.jpg'),
  f27: require('../../assets/avatars/f27.jpg'),
  m27: require('../../assets/avatars/m27.jpg'),
} as const;

export type SeedAvatarId = keyof typeof SEED_AVATAR_POOL;

const USER_AVATAR_KEY: Record<string, SeedAvatarId> = {
  'aysel.travels': 'f01', // Aysel Həsənova (F)
  'leyla.kyoto': 'f02', // Leyla Əliyeva (F)
  'narmin.art': 'f03', // Nərmin Məmmədova (F)
  'nergiz.bedelo': 'f04', // Nərgiz Bədəlova (F)
  'ayten.babaye': 'f05', // Aytən Babayeva (F)
  'gunay.tagiye': 'f06', // Günay Tağıyeva (F)
  'sebine.fereco': 'f07', // Səbinə Fərəcova (F)
  'leman.rzayev': 'f08', // Ləman Rzayeva (F)
  'zehra.sahbaz': 'f09', // Zəhra Şahbazova (F)
  'fidan.sefero': 'f10', // Fidan Səfərova (F)
  'ulviyye.mecido': 'f11', // Ülviyyə Məcidova (F)
  'nurane.veliye': 'f12', // Nuranə Vəliyeva (F)
  'aynur.meliko': 'f13', // Aynur Məlikova (F)
  'gunel.sukuro': 'f14', // Günel Şükürova (F)
  'nigar.bayram': 'f15', // Nigar Bayramova (F)
  'rena.orucov': 'f16', // Rəna Orucova (F)
  'pervin.aslano': 'f17', // Pərvin Aslanova (F)
  'vusale.zeynal': 'f18', // Vüsalə Zeynalova (F)
  'aygun.elekbe': 'f19', // Aygün Ələkbərova (F)
  'sevinc.rustem': 'f20', // Sevinc Rüstəmova (F)
  'sebnem.salaho': 'f21', // Şəbnəm Salahova (F)
  'jale.babaye': 'f22', // Jalə Babayeva (F)
  'arzu.qasimo': 'f23', // Arzu Qasımova (F)
  'lale.musaye': 'f24', // Lalə Musayeva (F)
  'kemale.rzayev': 'f25', // Kəmalə Rzayeva (F)
  'medine.sadiqo': 'f26', // Mədinə Sadıqova (F)
  'banu.zulfuq': 'f27', // Banu Zülfüqarova (F)
  'ilahe.mecido': 'f01', // İlahə Məcidova (F)
  'gulnar.suleym': 'f02', // Gülnar Süleymanova (F)
  'tehmine.sukuro': 'f03', // Təhminə Şükürova (F)
  'natevan.memmed': 'f04', // Natəvan Məmmədova (F)
  'firuze.aslano': 'f05', // Firuzə Aslanova (F)
  'zuleyxa.imanov': 'f06', // Züleyxa İmanova (F)
  'aydan.rustem': 'f07', // Aydan Rüstəmova (F)
  'cemile.nebiye': 'f08', // Cəmilə Nəbiyeva (F)
  'meryem.qasimo': 'f09', // Məryəm Qasımova (F)
  'deniz.qurban': 'f10', // Dəniz Qurbanova (F)
  'aylin.sadiqo': 'f11', // Aylin Sadıqova (F)
  'sema.isgend': 'f12', // Səma İsgəndərova (F)
  'tamilla.suleym': 'f13', // Tamilla Süleymanova (F)
  'roya.mehdiy': 'f14', // Röya Mehdiyeva (F)
  'solmaz.memmed': 'f15', // Solmaz Məmmədova (F)
  'emin_nomad': 'm01', // Emin Rzayev (M)
  'murad_routes': 'm02', // Murad Quliyev (M)
  'kenan.foodie': 'm03', // Kənan Bayramov (M)
  'tural.eliyev': 'm04', // Tural Əliyev (M)
  'resad.sadiqo': 'm05', // Rəşad Sadıqov (M)
  'ferid.isgend': 'm06', // Fərid İsgəndərov (M)
  'orxan.cabbar': 'm07', // Orxan Cabbarov (M)
  'vuqar.suleym': 'm08', // Vüqar Süleymanov (M)
  'elvin.mehdiy': 'm09', // Elvin Mehdiyev (M)
  'nicat.mirzey': 'm10', // Nicat Mirzəyev (M)
  'cavidan.memmed': 'm11', // Cavidan Məmmədov (M)
  'kamran.keriml': 'm12', // Kamran Kərimli (M)
  'rauf.penaho': 'm13', // Rauf Pənahov (M)
  'samir.imanov': 'm14', // Samir İmanov (M)
  'ilkin.huseyn': 'm15', // İlkin Hüseynov (M)
  'anar.abbaso': 'm16', // Anar Abbasov (M)
  'elcin.nebiye': 'm17', // Elçin Nəbiyev (M)
  'fuad.ehmedo': 'm18', // Fuad Əhmədov (M)
  'zaur.dadaso': 'm19', // Zaur Dadaşov (M)
  'emil.qurban': 'm20', // Emil Qurbanov (M)
  'ramin.heseno': 'm21', // Ramin Həsənov (M)
  'nihad.cefero': 'm22', // Nihad Cəfərov (M)
  'tunar.isgend': 'm23', // Tunar İsgəndərov (M)
  'ayxan.bedelo': 'm24', // Ayxan Bədəlov (M)
  'omer.nesiro': 'm25', // Ömər Nəsirov (M)
  'yusif.mehdiy': 'm26', // Yusif Mehdiyev (M)
  'kerim.fereco': 'm27', // Kərim Fərəcov (M)
  'senan.quliye': 'm01', // Sənan Quliyev (M)
  'xeyal.sefero': 'm02', // Xəyal Səfərov (M)
  'aqsin.fetull': 'm03', // Aqşin Fətullayev (M)
  'sahin.meliko': 'm04', // Şahin Məlikov (M)
  'bextiyar.bagiro': 'm05', // Bəxtiyar Bağırov (M)
  'fexri.orucov': 'm06', // Fəxri Orucov (M)
  'elsen.xelilo': 'm07', // Elşən Xəlilov (M)
  'babek.elekbe': 'm08', // Babək Ələkbərov (M)
  'togrul.haciye': 'm09', // Toğrul Hacıyev (M)
  'eldar.babaye': 'm10', // Eldar Babayev (M)
  'merdan.tagiye': 'm11', // Mərdan Tağıyev (M)
  'perviz.rzayev': 'm12', // Pərviz Rzayev (M)
  'ismayil.sahbaz': 'm13', // İsmayıl Şahbazov (M)
  'sabir.mecido': 'm14', // Sabir Məcidov (M)
  'metin.meliko': 'm15', // Mətin Məlikov (M)
};

export function getSeedAvatarUrl(username?: string | null): string | null {
  if (!username) return null;
  const key = USER_AVATAR_KEY[username.trim().toLowerCase()];
  return key ? assetUri(SEED_AVATAR_POOL[key]) : null;
}

/** Gender-matched, stable travel photo for a seeded local guide keyed by its guide id. */
export function getGuideAvatarUrl(seedKey: string, gender: 'f' | 'm'): string {
  let sum = 0;
  for (const ch of seedKey) sum += ch.charCodeAt(0);
  const id = `${gender}${String((sum % 27) + 1).padStart(2, '0')}` as SeedAvatarId;
  return assetUri(SEED_AVATAR_POOL[id]) ?? '';
}
