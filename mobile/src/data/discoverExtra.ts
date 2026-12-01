import type { Language } from '../i18n/strings';

type L = Record<Language, string>;
const l = (az: string, en: string, ru: string): L => ({ az, en, ru });

export type DiscoverKind = 'clothing' | 'music';
export type ClothingCategory = 'traditional' | 'modern' | 'market';
export type MusicCategory = 'traditional' | 'live' | 'venue';

export type DiscoverSeedItem = {
  id: string;
  countryIso2: string;
  citySlug: string;
  cityName: L;
  kind: DiscoverKind;
  category: ClothingCategory | MusicCategory;
  title: L;
  subtitle: L;
  about: L;
  area: string;
  venue?: string;
  usdMin: number;
  usdMax?: number;
  website: string;
  wikiImageTitle: string;
  rating: number;
  reviewsCount: number;
  openNow: boolean;
};

export type GuideSpecialty = 'culture' | 'food' | 'routes' | 'housing' | 'student' | 'shopping';

export type LocalGuideSeed = {
  id: string;
  countryIso2: string;
  citySlug: string;
  cityName: L;
  name: string;
  role: L;
  bio: L;
  highlights: { az: string[]; en: string[]; ru: string[] };
  languages: string[];
  specialties: GuideSpecialty[];
  experienceYears: number;
  rating: number;
  reviewsCount: number;
  hourlyUsd: number;
  responseTime: L;
  verified: boolean;
  online: boolean;
};

type RawDiscover = [
  country: string,
  citySlug: string,
  cityAz: string,
  cityEn: string,
  cityRu: string,
  kind: DiscoverKind,
  category: ClothingCategory | MusicCategory,
  titleAz: string,
  titleEn: string,
  titleRu: string,
  subAz: string,
  subEn: string,
  subRu: string,
  aboutAz: string,
  aboutEn: string,
  aboutRu: string,
  area: string,
  usdMin: number,
  usdMax: number,
  website: string,
  wikiImageTitle: string,
];

const RAW_DISCOVER: RawDiscover[] = [
  // AZ
  ['AZ', 'sheki', 'Şəki', 'Sheki', 'Шеки', 'clothing', 'traditional', 'Şəki ipək kəlağayısı', 'Sheki silk kelaghayi', 'Шёлковый кялагаи (Шеки)', 'UNESCO irsi · İpək baş örtüyü', 'UNESCO heritage · Hand-dyed silk', 'Наследие ЮНЕСКО · Шёлк', 'Təbii bitki boyaları ilə basmanaxış üsulu ilə hazırlanan milli Azərbaycan ipək baş örtüyü.', 'Traditional Azerbaijani patterned silk headscarf crafted using woodblock batik.', 'Традиционный шёлковый платок с ручной набойкой натуральными красителями.', 'Yuxarı Baş', 25, 90, 'https://en.wikipedia.org/wiki/Kelaghayi', 'Kelaghayi'],
  ['AZ', 'baku', 'Bakı', 'Baku', 'Баку', 'clothing', 'modern', 'Nizami küçəsi və Port Baku butikləri', 'Nizami St & Port Baku fashion', 'Улица Низами и Port Baku', 'Yerli dizaynerlər və moda', 'Local designers & fashion', 'Местные дизайнеры и бутики', 'Bakının mərkəzində müasir Azərbaycan dizaynerlərinin kapsul kolleksiyaları və qlobal brendlər.', 'Modern Azerbaijani capsule fashion labels alongside international flagship boutiques.', 'Коллекции современных азербайджанских дизайнеров и бутики в центре города.', 'Səbail / Port Baku', 40, 220, 'https://en.wikipedia.org/wiki/Nizami_Street', 'Baku Boulevard'],
  ['AZ', 'baku', 'Bakı', 'Baku', 'Баку', 'music', 'traditional', 'Azərbaycan Muğamı və Tar sənəti', 'Azerbaijani Mugham & Tar', 'Азербайджанский мугам и тар', 'Beynəlxalq Muğam Mərkəzi', 'International Mugham Center', 'Центр мугама', 'Dənizkənarı bulvarda canlı muğam, tar və kamança axşamları.', 'Live UNESCO-listed Mugham performances with tar and kamancha on the Caspian boulevard.', 'Живые вечера мугама, тара и кяманчи на Приморском бульваре.', 'Bakı Bulvarı', 10, 35, 'https://mugamcenter.az', 'Mugham'],
  ['AZ', 'baku', 'Bakı', 'Baku', 'Баку', 'music', 'live', 'Bakı Caz Mərkəzi', 'Baku Jazz Center', 'Бакинский джаз-центр', 'Canlı etno-caz səhnəsi', 'Live ethno-jazz stage', 'Живая сцена этно-джаза', 'Vaqif Mustafazadə irsindən ilhamlanan axşam caz konsertləri.', 'Evening live jazz sessions blending classical jazz with Azerbaijani mugham motifs.', 'Вечерние джазовые концерты в традиции Бакинской школы этно-джаза.', 'Rəşid Behbudov küç.', 12, 30, 'https://en.wikipedia.org/wiki/Azerbaijani_jazz', 'Baku'],

  // TR
  ['TR', 'istanbul', 'İstanbul', 'Istanbul', 'Стамбул', 'clothing', 'market', 'Kapalıçarşı ipək və kaftan dükanları', 'Grand Bazaar silk & kaftans', 'Шёлк и кафтаны Гранд-Базара', 'Tarixi tekstil bazarı', 'Historic textile bazaar', 'Исторический текстиль', 'Osmanlı naxışlı ipək şallar, kətan geyimlər və əl işi dəri məmulatları.', 'Handwoven silk scarves, embroidered linen tunics and artisanal leather ateliers.', 'Шёлковые шали ручной работы, льняные туники и традиционные узоры.', 'Beyazıt', 20, 140, 'https://en.wikipedia.org/wiki/Grand_Bazaar,_Istanbul', 'Grand Bazaar, Istanbul'],
  ['TR', 'istanbul', 'İstanbul', 'Istanbul', 'Стамбул', 'clothing', 'modern', 'Nişantaşı Moda Məhəlləsi', 'Nişantaşı Fashion District', 'Модный квартал Нишанташи', 'Türk dizayner butikləri', 'Turkish designer boutiques', 'Турецкие дизайнеры', 'Abdi İpekçi prospektində müasir türk geyim brendləri və atelyelər.', 'Flagship Turkish fashion houses and contemporary tailoring along Abdi İpekçi Avenue.', 'Флагманские турецкие бренды и современные ателье в центре Стамбула.', 'Şişli', 45, 250, 'https://en.wikipedia.org/wiki/Ni%C5%9Fanta%C5%9F%C4%B1', 'Turkish clothing'],
  ['TR', 'istanbul', 'İstanbul', 'Istanbul', 'Стамбул', 'music', 'live', 'Nardis Jazz Club', 'Nardis Jazz Club', 'Джаз-клуб Nardis', 'Galata altında canlı caz', 'Intimate Galata jazz club', 'Камерный джаз у Галаты', 'Hər axşam yerli və xarici musiqiçilərin canlı çıxış etdiyi məşhur klub.', 'Istanbul’s renowned live jazz cellar steps from Galata Tower.', 'Знаменитый стамбульский джаз-клуб в паре минут от Галатской башни.', 'Galata', 12, 28, 'https://nardisjazz.com', 'Galata Tower'],
  ['TR', 'izmir', 'İzmir', 'İzmir', 'Измир', 'music', 'venue', 'Əhməd Adnan Sayqun Sənət Mərkəzi', 'Ahmed Adnan Saygun Arts Center', 'Центр искусств А. А. Сайгуна', 'Simfonik və klassik zal', 'Symphonic & acoustic hall', 'Симфонический зал', 'Akustik konsert zalında klassik, caz və Anadolu musiqisi axşamları.', 'Premier concert hall hosting symphonic, acoustic and Anatolian folk concerts.', 'Концертный зал мирового класса для симфонических и камерных вечеров.', 'Konak', 8, 30, 'https://www.aassm.org.tr', 'Oud'],

  // JP
  ['JP', 'kyoto', 'Kioto', 'Kyoto', 'Киото', 'clothing', 'traditional', 'Gion Kimono və Yukata ənənəsi', 'Kyoto Kimono & Nishijin silk', 'Кимоно и шёлк Нисидзин', 'Ənənəvi yapon geyimi', 'Traditional silk attire', 'Традиционная одежда', 'Nishijin toxuculuq məhəlləsində əl ilə toxunan ipək kimono və gündəlik yukata geyimi.', 'Hand-dyed Nishijin silk kimono ateliers and traditional wooden geta footwear in Gion.', 'Мастерские шёлковых кимоно в районе Гион и ткацкие традиции Нисидзин.', 'Gion / Nishijin', 35, 180, 'https://en.wikipedia.org/wiki/Kimono', 'Kimono'],
  ['JP', 'tokyo', 'Tokio', 'Tokyo', 'Токио', 'clothing', 'modern', 'Harajuku & Ginza küçə modası', 'Harajuku & Ginza street style', 'Уличная мода Харадзюку и Гинза', 'Yapon avanqard və denim', 'Japanese avant-garde & denim', 'Японский авангард', 'Cat Street vintaj mağazaları, Yapon selvedge denim brendləri və minimalist dizayn.', 'Selvedge denim specialists, Cat Street vintage boutiques and minimalist Japanese designers.', 'Культовый японский деним, винтаж на Кэт-стрит и концептуальные бутики.', 'Shibuya / Ginza', 40, 260, 'https://en.wikipedia.org/wiki/Japanese_street_fashion', 'Takeshita Street'],
  ['JP', 'tokyo', 'Tokio', 'Tokyo', 'Токио', 'music', 'live', 'Blue Note Tokyo', 'Blue Note Tokyo', 'Blue Note Токио', 'Aoyama-da canlı caz səhnəsi', 'Iconic Aoyama jazz club', 'Легендарный джаз-клуб', 'Minami-Aoyamada dünya səviyyəli caz və city-pop ifaçılarının canlı konsertləri.', 'World-renowned live jazz and fusion stage in Minami-Aoyama.', 'Всемирно известная сцена джаза и фьюжн в районе Минами-Аояма.', 'Minami-Aoyama', 45, 95, 'https://www.bluenote.co.jp', 'Shamisen'],
  ['JP', 'kyoto', 'Kioto', 'Kyoto', 'Киото', 'music', 'traditional', 'Şamisen, Koto və Qaqaku axşamları', 'Shamisen, Koto & Gagaku arts', 'Сямисэн, кото и гагаку', 'Gion Corner ənənəvi musiqisi', 'Gion Corner heritage stage', 'Традиционная музыка Киото', 'Üçsimli şamisen və koto alətləri ilə klassik yapon saray musiqisi nümayişi.', 'Traditional three-stringed shamisen, koto harp and ancient Gagaku court performances.', 'Вечера классической придворной музыки на сямисэне и кото в Киото.', 'Gion', 28, 55, 'https://en.wikipedia.org/wiki/Gagaku', 'Gagaku'],

  // FR
  ['FR', 'paris', 'Paris', 'Paris', 'Париж', 'clothing', 'modern', 'Le Marais və Rue Saint-Honoré modası', 'Le Marais & Saint-Honoré ateliers', 'Мода Маре и Сент-Оноре', 'Fransız kapsul qarderobu', 'Effortless Parisian style', 'Парижский стиль', 'Müstəqil fransız brendləri, breton zolaqlı sviterlər və kiçik atelyelər.', 'Independent French labels, classic Marinière knitwear and historic Parisian houses.', 'Независимые французские бренды, классический трикотаж и модные дома.', 'Le Marais', 55, 320, 'https://en.wikipedia.org/wiki/French_fashion', 'Haute couture'],
  ['FR', 'lyon', 'Lion', 'Lyon', 'Лион', 'clothing', 'traditional', 'Croix-Rousse ipəkçilik irsi', 'Lyon Silk Weavers (Canuts)', 'Шёлк Лиона (Круа-Русс)', 'Tarixi fransız ipək sənəti', 'Historic French silk heritage', 'Историческое шелководство', '500 illik fransız ipək yaylıqları və əl dəzgahı emalatxanaları.', 'Historic silk weaving workshops and painted-silk foulards in Croix-Rousse.', 'Старинные ткацкие мастерские лионского шёлка и росписи по ткани.', 'Croix-Rousse', 35, 160, 'https://en.wikipedia.org/wiki/History_of_silk', 'French fashion'],
  ['FR', 'paris', 'Paris', 'Paris', 'Париж', 'music', 'venue', 'Palais Garnier və Le Caveau de la Huchette', 'Palais Garnier & Latin Quarter Jazz', 'Опера Гарнье и джаз', 'Opera, şanson və canlı caz', 'Opera, chanson & cellar jazz', 'Опера, шансон и джаз', 'XIX əsr möhtəşəm opera zalı və Sena sahilində 1946-cı ildən fəaliyyət göstərən caz zirzəmisi.', 'Beaux-Arts opera stage and Paris’s iconic 1946 subterranean swing jazz club.', 'Гранд-Опера XIX века и легендарный джазовый подвал 1946 года в Латинском квартале.', 'Opéra / Saint-Michel', 16, 120, 'https://www.operadeparis.fr', 'Palais Garnier'],

  // ES
  ['ES', 'seville', 'Sevilya', 'Seville', 'Севилья', 'clothing', 'traditional', 'Manton de Manila və Flamenko geyimi', 'Andalusian Mantón & Flamenco dress', 'Андалузская шаль и платье фламенко', 'Ənənəvi Əndəlus sənəti', 'Andalusian craft', 'Андалузское ремесло', 'Əl naxışlı ipək şallar (mantón), kordoba şlyapası və xüsusi tikilmiş rəqs geyimləri.', 'Hand-embroidered silk Manila shawls, Cordoban hats and bespoke Seville ateliers.', 'Вышитые вручную шёлковые шали и традиционные андалузские ателье.', 'Triana', 40, 240, 'https://en.wikipedia.org/wiki/Traje_de_flamenca', 'Traje de flamenca'],
  ['ES', 'madrid', 'Madrid', 'Madrid', 'Мадрид', 'music', 'traditional', 'Corral de la Morería · Canlı Flamenko', 'Corral de la Morería Flamenco', 'Фламенко в Corral de la Morería', 'Dünyanın ən qədim tablao-su', 'Historic Madrid tablao', 'Старейшее таблао Мадрида', '1956-cı ildən bəri akustik gitara, kaxon və canlı rəqs ilə əsl flamenko axşamları.', 'World-famous 1956 flamenco tablao featuring master acoustic guitarists and cantaores.', 'Знаменитое таблао с 1956 года: испанская гитара и живое фламенко.', 'La Latina', 45, 90, 'https://corraldelamoreria.com', 'Flamenco'],

  // IT
  ['IT', 'milan', 'Milan', 'Milan', 'Милан', 'clothing', 'modern', 'Quadrilatero della Moda & Brera', 'Milan Fashion Quadrilatero', 'Квартал моды Милана', 'İtalyan dərzilik və dizayn', 'Italian tailoring & silk', 'Итальянский пошив', 'Via Montenapoleone vitrinləri və Brera məhəlləsində sənətkar dəri ayaqqabı emalatxanaları.', 'Iconic Milan fashion streets paired with independent leather and knitwear workshops in Brera.', 'Легендарные модные улицы и семейные кожевенные мастерские в районе Брера.', 'Brera / Montenapoleone', 60, 450, 'https://en.wikipedia.org/wiki/Quadrilatero_della_Moda', 'Italian fashion'],
  ['IT', 'milan', 'Milan', 'Milan', 'Милан', 'music', 'venue', 'Teatro alla Scala', 'Teatro alla Scala', 'Театр Ла Скала', 'Dünya klassik opera səhnəsi', 'World opera landmark', 'Мировая сцена оперы', '1778-ci ildən klassik italyan operası və simfonik orkestr konsertləri.', 'Historic 1778 opera house staging Verdi, Puccini and philharmonic concerts.', 'Исторический оперный театр 1778 года с концертами классической музыки.', 'Centro', 30, 220, 'https://www.teatroallascala.org', 'La Scala'],

  // GB
  ['GB', 'london', 'London', 'London', 'Лондон', 'clothing', 'modern', 'Savile Row & Camden Market', 'Savile Row & Camden Vintage', 'Сэвил-Роу и рынок Камден', 'Klassik kostyum və vintaj', 'Bespoke tailoring & street vintage', 'Классика и винтаж', 'Klassik ingilis kostyum tikişi ilə yanaşı Camden bazarında alternativ geyim və gənclik modası.', 'Savile Row bespoke tailoring traditions and Camden’s eclectic vintage clothing stalls.', 'От классических портных Сэвил-Роу до винтажных лавок рынка Камден.', 'Mayfair / Camden', 30, 350, 'https://en.wikipedia.org/wiki/Savile_Row_tailoring', 'Tartan'],
  ['GB', 'edinburgh', 'Edinburq', 'Edinburgh', 'Эдинбург', 'clothing', 'traditional', 'Şotland Tartan və Kilt Toxuculuğu', 'Scottish Tartan & Cashmere', 'Шотландский тартан и кашемир', 'Royal Mile yun və kaşmir', 'Highland wool & tartan', 'Традиционный тартан', 'Royal Mile boyunca əsl şotland yunu, klan naxışlı tartan şərflər və kiltlər.', 'Authentic Highland woven tartan kilts and Scottish Borders cashmere scarves on the Royal Mile.', 'Аутентичная шотландская шерсть, шарфы из тартана и кашемир.', 'Royal Mile', 35, 220, 'https://en.wikipedia.org/wiki/Tartan', 'Scottish highland dress'],
  ['GB', 'london', 'London', 'London', 'Лондон', 'music', 'live', 'Ronnie Scott’s & Abbey Road irsi', 'Ronnie Scott’s Jazz & Abbey Road', 'Джаз-клуб Ронни Скотта', 'Soho canlı caz və Brit-pop', 'Soho jazz & rock heritage', 'Джаз в Сохо и история рока', '1959-cu ildən Sohoda canlı caz gecələri və London musiqi tarixinin mərkəzi.', 'Legendary 1959 Soho live jazz club alongside St John’s Wood music landmarks.', 'Знаменитый лондонский джаз-клуб 1959 года в Сохо.', 'Soho', 25, 75, 'https://www.ronniescotts.co.uk', 'Ronnie Scott\'s Jazz Club'],

  // CN
  ['CN', 'shanghai', 'Şanxay', 'Shanghai', 'Шанхай', 'clothing', 'traditional', 'Hanfu və Qipao (Cheongsam) ipək geyimi', 'Hanfu & Shanghai Qipao Silk', 'Ханьфу и шанхайское ципао', 'Ənənəvi Çin ipək modası', 'Classic Chinese silk attire', 'Традиционный шёлк', 'Tianzifang və Xintiandi məhəllələrində müasir interpretasiyalı ipək qipao və hanfu atelyeləri.', 'Hand-tailored silk qipao and neo-Chinese hanfu fashion boutiques in Tianzifang.', 'Ателье современного ханьфу и шёлкового ципао в районе Тяньцзыфан.', 'Tianzifang', 40, 200, 'https://en.wikipedia.org/wiki/Cheongsam', 'Hanfu'],
  ['CN', 'beijing', 'Pekin', 'Beijing', 'Пекин', 'music', 'traditional', 'Pekin Operası və Quzheng / Erhu', 'Peking Opera & Guzheng Zither', 'Пекинская опера и гучжэн', 'Qianmen akustik teatrı', 'Liyuan acoustic theatre', 'Театр пекинской оперы', 'Ənənəvi ipək simli guzheng, erhu və maskalı klassik Çin teatrı.', 'Classical erhu fiddle, 21-string guzheng harp and traditional Peking Opera staging.', 'Классическая пекинская опера и концерты на традиционных инструментах гучжэн и эрху.', 'Qianmen', 18, 60, 'https://en.wikipedia.org/wiki/Peking_opera', 'Guzheng'],

  // TH
  ['TH', 'bangkok', 'Banqkok', 'Bangkok', 'Бангкок', 'clothing', 'traditional', 'Tay ipəyi və Chut Thai', 'Thai Silk & Chatuchak Artisan Wear', 'Тайский шёлк и рынок Чатучак', 'Jim Thompson irsi və bazar', 'Jim Thompson silk & local wear', 'Тайский шёлк и хлопок', 'Əl toxunmuş Tay ipəyi, rahat tropik kətan köynəklər və Chatuchak geyim sıraları.', 'Lustrous handwoven Thai silk and breezy artisanal cotton designs.', 'Знаменитый тайский шёлк ручной работы и лёгкая одежда из натурального хлопка.', 'Pathum Wan', 15, 110, 'https://en.wikipedia.org/wiki/Thai_silk', 'Thai silk'],
  ['TH', 'bangkok', 'Banqkok', 'Bangkok', 'Бангкок', 'music', 'live', 'The Bamboo Bar & Piphat musiqisi', 'Bangkok Jazz & Traditional Piphat', 'Джаз и музыка пипхат', 'Canlı caz və klassik Tay səsi', 'Riverside jazz & classical Thai', 'Живой джаз и пипхат', 'Banqkokun 1953-cü ildən bəri ilk caz barı və klassik Tay ksilofon ansamblları.', 'Bangkok’s iconic 1953 jazz lounge alongside traditional Piphat wooden xylophone performances.', 'Старейший джаз-бар Бангкока и ансамбли классической тайской музыки.', 'Bang Rak', 15, 45, 'https://en.wikipedia.org/wiki/Piphat', 'Ranat ek'],

  // AE
  ['AE', 'dubai', 'Dubay', 'Dubai', 'Дубай', 'clothing', 'traditional', 'Əmirlik Kəndurası, Abaya və Souk Tekstili', 'Emirati Kandura, Abaya & Bur Dubai Souk', 'Кандура, абайя и рынок тканей', 'Müasir təvazökar dəb və bazar', 'Modest couture & Textile Souk', 'Модная восточная одежда', 'Bur Dubay Tekstil Bazarında incə ipək parçalar, müasir abaya və zərgərlik dizaynları.', 'Fine embroidered fabrics in Bur Dubai Textile Souk alongside contemporary modest fashion.', 'Тканевый рынок Бур-Дубая, авторские абайи и лёгкие ткани для жаркого климата.', 'Bur Dubai', 30, 190, 'https://en.wikipedia.org/wiki/Kandura', 'Textile Souk Dubai'],
  ['AE', 'abudhabi', 'Əbu-Dabi', 'Abu Dhabi', 'Абу-Даби', 'music', 'traditional', 'Ərəb Udu, Qanun və Dubai Opera', 'Arabic Oud & Dubai Opera Season', 'Арабский уд и Дубайская опера', 'Klassik ərəb səsi və konsertlər', 'Classical Maqam & Opera', 'Макам и концертный зал', 'Ənənəvi oud və qanun musiqisindən dünya orkestrlərinin qastrollarına qədər.', 'Traditional Arabic Oud maqam evenings and symphonic shows at Dubai Opera.', 'Вечера классического арабского уда и концерты мировой сцены в Дубайской опере.', 'Downtown', 25, 140, 'https://www.dubaiopera.com', 'Dubai Opera'],

  // EG
  ['EG', 'cairo', 'Qahirə', 'Cairo', 'Каир', 'clothing', 'traditional', 'Misir Pambığı və Xan əl-Xəlili geyimi', 'Egyptian Cotton & Khan el-Khalili', 'Египетский хлопок и Хан-эль-Халили', 'Dünyaca məşhur təbii pambıq', 'Fine long-staple cotton', 'Знаменитый хлопок', 'Dünyanın ən keyfiyyətli Misir pambığından tikilmiş galabeya və kətan geyimlər.', 'Breathable Nile-valley cotton tunics and artisanal textiles inside Khan el-Khalili.', 'Лёгкая одежда из знаменитого египетского длинноволокнистого хлопка.', 'Islamic Cairo', 12, 75, 'https://en.wikipedia.org/wiki/Galabeya', 'Khan el-Khalili'],
  ['EG', 'cairo', 'Qahirə', 'Cairo', 'Каир', 'music', 'venue', 'Qahirə Opera Evi və El Sawy Culturewheel', 'Cairo Opera House & Classical Maqam', 'Каирская опера и макам', 'Zamalek adasında canlı musiqi', 'Zamalek music & heritage', 'Музыка на острове Замалек', 'Klassik ərəb musiqisi, oud ansamblları və Zamalekdə müasir akustik konsertlər.', 'Arabic classical orchestral nights and acoustic indie concerts on Zamalek Island.', 'Концерты классической арабской музыки и современной сцены в районе Замалек.', 'Zamalek', 8, 35, 'https://www.cairoopera.org', 'Cairo Opera House'],

  // MA
  ['MA', 'marrakesh', 'Mərrakeş', 'Marrakesh', 'Марракеш', 'clothing', 'traditional', 'Mərakeş Cəllabası, Kaftan və Babuş', 'Moroccan Djellaba, Kaftan & Babouche', 'Джеллаба, кафтан и бабуши', 'Fes və Mərrakeş sənətkarlığı', 'Medina leather & weave', 'Ремесленные суки Медины', 'Əl işi dəri babuş ayaqqabılar, yundan cəllabalar və zərli kaftan atelyeləri.', 'Handcrafted Medina leather babouche slippers, woven wool djellabas and artisan kaftans.', 'Кожаные бабуши ручной работы, шерстяные джеллабы и вышитые кафтаны.', 'Medina', 20, 130, 'https://en.wikipedia.org/wiki/Djellaba', 'Djellaba'],
  ['MA', 'marrakesh', 'Mərrakeş', 'Marrakesh', 'Марракеш', 'music', 'traditional', 'Gnawa və Əndəlus musiqisi', 'Gnawa & Moroccan Andalusi Music', 'Музыка гнава и андалуси', 'UNESCO irsi · Ritmik canlı ifa', 'UNESCO heritage · Hypnotic rhythm', 'Наследие ЮНЕСКО · Ритм гнава', 'Guembri simli aləti və qraqeb kastañetləri ilə canlı Gnawa və Sufi musiqi axşamları.', 'Hypnotic guembri bass lute rhythms and historic Andalusi ensembles in Medina riads.', 'Традиционная музыка гнава на трёхструнном гембри в риадах старой Медины.', 'Gueliz / Medina', 10, 40, 'https://en.wikipedia.org/wiki/Gnawa_music', 'Gnawa music'],

  // ZA
  ['ZA', 'cape-town', 'Keyptaun', 'Cape Town', 'Кейптаун', 'clothing', 'modern', 'Shweshwe parça və Watershed dizaynerləri', 'Shweshwe Heritage & Watershed Crafts', 'Ткани швешве и дизайн в Waterfront', 'Cənubi Afrika moda dizaynı', 'South African textiles', 'Южноафриканский дизайн', 'V&A Waterfront Watershed salonunda yerli Afrika printləri və sənətkar moda.', 'Vibrant Shweshwe indigo prints and contemporary South African makers at V&A Waterfront.', 'Авторская мода из традиционных тканей швешве в центре V&A Waterfront.', 'V&A Waterfront', 20, 120, 'https://en.wikipedia.org/wiki/Shweshwe', 'Shweshwe'],
  ['ZA', 'cape-town', 'Keyptaun', 'Cape Town', 'Кейптаун', 'music', 'live', 'The Crypt Jazz & Amapiano səhnəsi', 'Cape Jazz & Marimba Sessions', 'Кейп-джаз и маримба', 'St George katedralı altında caz', 'Historic cathedral jazz cellar', 'Джазовый подвал и маримба', 'Cənubi Afrika marimba ritmləri və məşhur Cape Jazz konsertləri.', 'Historic subterranean jazz sessions under St. George’s Cathedral alongside vibrant marimba.', 'Легендарный джазовый клуб под собором Св. Георгия и живые ритмы кейп-джаза.', 'CBD', 12, 35, 'https://en.wikipedia.org/wiki/Cape_jazz', 'Marimba'],

  // TN
  ['TN', 'tunis', 'Tunis', 'Tunis', 'Тунис', 'clothing', 'traditional', 'Tunis Şeşiyası və Cəbbə geyimi', 'Tunisian Chechia & Jebba Crafts', 'Тунисская феска шешия и джебба', 'Medina əl toxumaları', 'Medina woven heritage', 'Мастерские Медины', 'UNESCO namizədi olan qırmızı yun şeşiya papaqları və naxışlı kətan geyimlər.', 'Centuries-old red wool Chechia hat workshops and embroidered Jebba tunics in Tunis Medina.', 'Традиционные шерстяные головные уборы шешия и вышитые туники в Медине.', 'Medina', 15, 85, 'https://en.wikipedia.org/wiki/Chechia', 'Chechia'],
  ['TN', 'tunis', 'Tunis', 'Tunis', 'Тунис', 'music', 'traditional', 'Maluf musiqisi və Kartaca Səhnəsi', 'Tunisian Malouf & Carthage Stage', 'Малуф и театр Карфагена', 'Əndəlus köklü klassik musiqi', 'Classical Andalusian Malouf', 'Классический малуф', 'Ulu Kartaca amfiteatrında yay konsertləri və ənənəvi Maluf orkestri.', 'Historic Malouf chamber music and open-air concerts at the Roman amphitheatre of Carthage.', 'Классический тунисский малуф и концерты в амфитеатре Карфагена.', 'Carthage', 10, 40, 'https://en.wikipedia.org/wiki/Malouf', 'Malouf'],

  // KE
  ['KE', 'nairobi', 'Nayrobi', 'Nairobi', 'Найроби', 'clothing', 'traditional', 'Kikoy, Kitenge və Maasai Shuka', 'Maasai Shuka, Kikoy & Nairobi Crafts', 'Канга, китенге и ткани масаи', 'Şərqi Afrika rəngli parçaları', 'East African woven cotton', 'Яркие ткани Восточной Африки', 'Masai bazarlarında təbii pambıqdan Kikoy şərfləri və parlaq Kitenge dizaynları.', 'Vibrant Kenyan Kitenge wax-prints, handwoven Kikoy wraps and Maasai beaded leatherwear.', 'Традиционные хлопковые ткани кикой, яркий принт китенге и изделия из кожи.', 'Kilimani / CBD', 12, 65, 'https://en.wikipedia.org/wiki/Kanga_(garment)', 'Kanga (garment)'],
  ['KE', 'nairobi', 'Nayrobi', 'Nairobi', 'Найроби', 'music', 'live', 'Benga, Afro-Fusion & Alchemist', 'Benga Guitar & Nairobi Afro-Fusion', 'Бенга и афро-фьюжн Найроби', 'Canlı gitara və Şərqi Afrika ritmi', 'Live East African rhythm', 'Живой афро-фьюжн', 'Keniyanın məşhur gitara əsaslı Benga musiqisi və müasir Nayrobi canlı səhnələri.', 'Syncopated Kenyan Benga guitar grooves alongside contemporary Nairobi afro-fusion venues.', 'Заводная гитарная музыка бенга и современные концертные площадки Найроби.', 'Westlands', 10, 30, 'https://en.wikipedia.org/wiki/Benga_music', 'Nyatiti'],

  // US
  ['US', 'new-york', 'Nyu-York', 'New York', 'Нью-Йорк', 'clothing', 'modern', 'SoHo & Brooklyn Streetwear', 'SoHo & Williamsburg Fashion', 'Сохо и уличная мода Бруклина', 'Klassik denim və küçə stili', 'Iconic American streetwear', 'Американский стритвир', 'SoHo daş küçələrində dizayner mağazaları, Vintaj dəri gödəkçələr və Brooklyn butikləri.', 'Flagship streetwear houses in SoHo alongside curated vintage ateliers in Brooklyn.', 'Флагманские бренды стритвира в Сохо и винтажные бутики Бруклина.', 'SoHo / Williamsburg', 45, 280, 'https://en.wikipedia.org/wiki/SoHo,_Manhattan', 'SoHo, Manhattan'],
  ['US', 'new-york', 'Nyu-York', 'New York', 'Нью-Йорк', 'music', 'live', 'Village Vanguard & Blue Note NYC', 'Village Vanguard & Blue Note Jazz', 'Джаз-клубы Village Vanguard и Blue Note', 'Greenwich Village caz əfsanəsi', 'Birthplace of modern jazz', 'Колыбель современного джаза', '1935-ci ildən fasiləsiz canlı caz səhnəsi, Harlem Qospel və Broadway müziklları.', 'Historic Greenwich Village jazz cellars running live sets nightly since the 1930s.', 'Легендарные джазовые клубы Гринвич-Виллидж, работающие с 1930-х годов.', 'Greenwich Village', 35, 95, 'https://www.villagevanguard.com', 'Village Vanguard'],

  // CA
  ['CA', 'montreal', 'Monreal', 'Montreal', 'Монреаль', 'clothing', 'modern', 'Mile End Dizaynerləri & Qış Geyimi', 'Canadian Heritage Outerwear & Mile End', 'Верхняя одежда и бутики Майл-Энда', 'Sərt qış üçün texniki dizayn', 'Cold-weather design & indie shops', 'Тёплая мода и локальные бренды', 'Şaxtalı qış üçün istilik qoruyucu kurtkalar və Monrealın müstəqil moda atelyeləri.', 'Technical cold-weather Canadian outerwear paired with independent Mile End fashion studios.', 'Технологичная зимняя одежда и независимые канадские дизайнеры.', 'Mile End', 60, 320, 'https://en.wikipedia.org/wiki/Mile_End,_Montreal', 'Parka'],
  ['CA', 'toronto', 'Toronto', 'Toronto', 'Торонто', 'music', 'venue', 'Massey Hall & Rex Hotel Jazz', 'Massey Hall & The Rex Jazz Bar', 'Massey Hall и джаз-бар The Rex', '1894-cü il akustik konsert zalı', '1894 landmark concert hall', 'Исторический зал 1894 года', 'Torontonun ən köhnə canlı caz barı və əfsanəvi Massey Hall səhnəsi.', 'Toronto’s historic 1894 acoustic concert hall and daily live jazz at The Rex.', 'Знаменитый концертный зал XIX века и ежедневный живой джаз в центре Торонто.', 'Queen St West', 15, 75, 'https://masseyhall.mhrth.com', 'Massey Hall'],

  // MX
  ['MX', 'oaxaca', 'Oaxaka', 'Oaxaca', 'Оахака', 'clothing', 'traditional', 'Oaxaka Huipil & Rebozo Toxuculuğu', 'Oaxacan Embroidered Huipil & Textiles', 'Вышивка уипиль и ткани Оахаки', 'Əl toxuması təbii pambıq', 'Indigenous loom craft', 'Традиционное ткачество', 'Təbii boyalarla rənglənmiş Zapotek geyimləri, huipil bluzları və naxışlı rebozo şalları.', 'Hand-loomed Zapotec huipil tunics and cochineal-dyed shawls crafted across Oaxaca valleys.', 'Традиционные блузы уипиль с ручной вышивкой и шарфы ребосо в Оахаке.', 'Centro', 25, 110, 'https://en.wikipedia.org/wiki/Huipil', 'Huipil'],
  ['MX', 'mexico-city', 'Mexiko', 'Mexico City', 'Мехико', 'music', 'traditional', 'Plaza Garibaldi · Canlı Mariachi', 'Mariachi at Plaza Garibaldi & Palacio', 'Мариачи на площади Гарибальди', 'UNESCO irsi · Meksika səsi', 'UNESCO-listed acoustic bands', 'Живые ансамбли мариачи', 'Axşam saatlarında violonçel, gitara və truba ilə canlı mariachi və bolero orkestrləri.', 'Lively trumpet, guitarrón and violin Mariachi serenades nightly in historic Mexico City.', 'Вечерние живые выступления оркестров мариачи на знаменитой площади Гарибальди.', 'Garibaldi', 10, 45, 'https://en.wikipedia.org/wiki/Mariachi', 'Mariachi'],

  // CU
  ['CU', 'havana', 'Havana', 'Havana', 'Гавана', 'clothing', 'traditional', 'Kuba Guayabera Kətan Köynəyi', 'Cuban Linen Guayabera Shirt', 'Кубинская льняная гуаябера', 'Dörd cibli klassik tropik geyim', 'Classic four-pocket linen', 'Классический кубинский лён', 'Havanada isti havalar üçün nəfəs alan 4 cibli ənənəvi kətan köynək.', 'Tailored four-pocket tropical linen Guayabera shirts popular across Old Havana.', 'Классическая лёгкая рубашка гуаябера из натурального льна с четырьмя карманами.', 'Habana Vieja', 25, 85, 'https://en.wikipedia.org/wiki/Guayabera', 'Guayabera'],
  ['CU', 'havana', 'Havana', 'Havana', 'Гавана', 'music', 'traditional', 'Son Cubano, Salsa & La Zorra y el Cuervo', 'Buena Vista Son Cubano & Jazz', 'Сон кубано и джаз Гаваны', 'Canlı Kuba ritmləri', 'Historic Cuban percussion & brass', 'Кубинский сон и сальса', 'Köhne Havanada canlı Son Cubano gitaraları, konqa ritmləri və Vedado caz klubu.', 'Acoustic Son Cubano trovas in Old Havana alongside vibrant Afro-Cuban jazz in Vedado.', 'Живой кубинский сон и румба на улицах Старой Гаваны и в джаз-клубах Ведадо.', 'Vedado / Vieja', 10, 35, 'https://en.wikipedia.org/wiki/Son_cubano', 'Tres (instrument)'],

  // DO
  ['DO', 'santo-domingo', 'Santo-Dominqo', 'Santo Domingo', 'Санто-Доминго', 'clothing', 'traditional', 'Dominikan Chacabana & Larimar bəzəkləri', 'Dominican Chacabana & Tropical Linen', 'Доминиканская чакабана и лён', 'Karib zərif kətan geyimləri', 'Caribbean tailored linen', 'Карибский лён', 'Zona Colonial atelyelərində tikilən yüngül Chacabana köynəkləri və mavi Larimar daşı.', 'Crisp Dominican Chacabana linen shirts and blue Larimar jewelry in Zona Colonial.', 'Лёгкие рубашки чакабана и украшения с карибским камнем ларимар в Колониальной зоне.', 'Zona Colonial', 30, 95, 'https://en.wikipedia.org/wiki/Guayabera', 'Zona Colonial'],
  ['DO', 'santo-domingo', 'Santo-Dominqo', 'Santo Domingo', 'Санто-Доминго', 'music', 'traditional', 'Merengue & Bachata Gecələri', 'UNESCO Merengue & Bachata Live', 'Меренге и бачата (ЮНЕСКО)', 'Zona Colonial canlı rəqs və musiqi', 'Heart of Caribbean rhythm', 'Живые ритмы Карибов', 'Bazar günləri Ruinas de San Francisco meydanında pulsuz canlı Merengue və Bachata axşamı.', 'Open-air Sunday Merengue & Bachata dance evenings by the historic San Francisco ruins.', 'Воскресные вечера живой музыки меренге и бачаты под открытым небом.', 'Zona Colonial', 0, 25, 'https://en.wikipedia.org/wiki/Bachata_(music)', 'Merengue music'],

  // BR
  ['BR', 'rio-de-janeiro', 'Rio-de-Janeyro', 'Rio de Janeiro', 'Рио-де-Жанейро', 'clothing', 'modern', 'Ipanema Çimərlik Dəbi & Havaianas', 'Ipanema Resort Wear & Havaianas', 'Пляжная мода Ипанемы', 'Braziliya tropik stili', 'Vibrant Rio beach fashion', 'Бразильский пляжный стиль', 'Braziliyanın rəngarəng yay geyimləri, Ipanema butikləri və orijinal Havaianas səndəlləri.', 'Colorful Rio resortwear boutiques around Praça Nossa Senhora da Paz in Ipanema.', 'Яркие коллекции бразильских дизайнеров и бутики в районе Ипанема.', 'Ipanema', 20, 120, 'https://en.wikipedia.org/wiki/Ipanema', 'Ipanema'],
  ['BR', 'rio-de-janeiro', 'Rio-de-Janeyro', 'Rio de Janeiro', 'Рио-де-Жанейро', 'music', 'traditional', 'Samba & Bossa Nova · Lapa / Rio Scenarium', 'Lapa Samba & Bossa Nova Nights', 'Самба и босса-нова в районе Лапа', 'Tarixi samba zalları', 'Rio Scenarium & Pedra do Sal', 'Легендарная самба Рио', 'Bazar ertəsi Pedra do Sal-da açıq səma sambası və Lapa-da canlı Bossa Nova.', 'Live samba circles at Pedra do Sal and historic three-story Rio Scenarium concerts.', 'Живые круги самбы на Педра-ду-Сал и культовые танцевальные залы района Лапа.', 'Lapa', 12, 35, 'https://rioscenarium.com.br', 'Samba'],

  // AR
  ['AR', 'buenos-aires', 'Buenos-Ayres', 'Buenos Aires', 'Буэнос-Айрес', 'clothing', 'modern', 'Palermo Soho Dəri və Qaço Geyimi', 'Palermo Soho Leather & Gaucho Wear', 'Кожа Палермо и стиль гаучо', 'Argentina dərisi və boinas', 'Artisan leather & ateliers', 'Аргентинская кожа', 'Buenos-Ayresdə yüksək keyfiyyətli əl işi dəri çəkmələr, gödəkçələr və Palermo dizayn mağazaları.', 'Buenos Aires artisanal leather jackets, suede boots and independent Palermo Soho boutiques.', 'Изделия из знаменитой аргентинской кожи и дизайнерские бутики в Палермо Сохо.', 'Palermo Soho', 45, 260, 'https://en.wikipedia.org/wiki/Palermo,_Buenos_Aires', 'Gaucho'],
  ['AR', 'buenos-aires', 'Buenos-Ayres', 'Buenos Aires', 'Буэнос-Айрес', 'music', 'venue', 'Teatro Colón & San Telmo Tango Milonga', 'Teatro Colón & San Telmo Tango', 'Театр Колон и танго Сан-Тельмо', 'Bandoneon və simfoniya', 'Bandoneon tango & grand opera', 'Опера и настоящее танго', 'Dünyanın ən yaxşı akustikalı opera teatrı və San Telmoda canlı bandoneonlu tango.', 'Historic 1908 Teatro Colón acoustics paired with authentic bandoneon milongas in San Telmo.', 'Театр Колон с выдающейся акустикой и ночные милонги танго с живым бандонеоном.', 'San Telmo / Centro', 15, 95, 'https://teatrocolon.org.ar', 'Teatro Colón'],

  // PE
  ['PE', 'cusco', 'Kusko', 'Cusco', 'Куско', 'clothing', 'traditional', 'Kusko Alpaka Yunu və Chullo Papağı', 'Cusco Baby Alpaca Knitwear & Chullo', 'Шерсть альпаки (Куско)', 'Əl toxunması And tekstili', 'Andean hand-loomed alpaca', 'Традиции Анд', 'And dağlarının soyuğundan qoruyan yumşaq baby-alpaka sviterləri və rəngli ponçolar.', 'Soft handwoven baby-alpaca sweaters, ponchos and traditional Andean patterned textiles.', 'Мягкие свитера и пончо из шерсти альпаки с традиционными орнаментами инков.', 'San Blas', 25, 135, 'https://en.wikipedia.org/wiki/Alpaca_fiber', 'Alpaca'],
  ['PE', 'lima', 'Lima', 'Lima', 'Лима', 'music', 'traditional', 'And Sikuri, Charango & Música Criolla', 'Andean Charango & Lima Peñas', 'Андская музыка и пеньяс Лимы', 'Barranco canlı gitara və kaxon', 'Cajón percussion & Andean flute', 'Кахон и флейта кена', 'Barranco məhəlləsində Peru kaxonu, charango və canlı Música Criolla axşamları.', 'Traditional Peruvian cajón box-drum, Spanish guitar and Andean flutes in Barranco peñas.', 'Вечера креольской музыки на перуанском кахоне и чаранго в богемном Барранко.', 'Barranco', 12, 35, 'https://en.wikipedia.org/wiki/Music_of_Peru', 'Charango'],

  // CO
  ['CO', 'medellin', 'Medellin', 'Medellín', 'Медельин', 'clothing', 'traditional', 'Vueltiao Papağı, Mochila və Kətan', 'Sombrero Vueltiao & Arhuaca Mochila', 'Сомбреро вуэльтиао и мочила', 'Kolumbiya xalq sənətkarlığı', 'Woven bags & Caribbean linen', 'Народные ремёсла', 'Əl toxunması Wayuu çantaları, Sombrero Vueltiao və El Poblado müasir Kolumbiya dizaynı.', 'Handwoven Wayuu mochila bags, coastal palm hats and Medellín textile boutiques.', 'Плетёные сумки вайю, шляпы вуэльтиао и колумбийские бренды в Медельине.', 'El Poblado', 20, 110, 'https://en.wikipedia.org/wiki/Sombrero_vueltiao', 'Sombrero vueltiao'],
  ['CO', 'cartagena', 'Kartaxena', 'Cartagena', 'Картахена', 'music', 'traditional', 'Cumbia, Vallenato & Cali Salsa', 'Cartagena Cumbia & Salsa Clubs', 'Кумбия и сальса Картахены', 'Getsemaní canlı nəfəsli səslər', 'Getsemaní live brass & salsa', 'Живая кумбия и сальса', 'Getsemaní meydanında akkordeonlu Vallenato, Cumbia və tarixi Havana Café salsa səhnəsi.', 'Vibrant accordion Vallenato, coastal Cumbia percussion and historic salsa clubs in Getsemaní.', 'Живая кумбия, аккордеон вальенато и сальса-клубы в колоритном районе Хетсемани.', 'Getsemaní', 10, 30, 'https://en.wikipedia.org/wiki/Cumbia', 'Cumbia'],

  // CL
  ['CL', 'santiago', 'Santyaqo', 'Santiago', 'Сантьяго', 'clothing', 'traditional', 'Çili Chamanto Ponçosu & Bellavista', 'Chilean Chamanto & Bellavista Wool', 'Чилийское пончо чаманто', 'İkiüzlü əl toxuması yun', 'Handwoven reversible ponchos', 'Традиционное ткачество', 'Mərkəzi Çilidə ustalar tərəfindən toxunan rəngli chamanto və Santyaqo müasir butikləri.', 'Reversible silk-and-wool Chamanto ponchos and artisan crafts in Barrio Bellavista.', 'Двусторонние чилийские пончо чаманто ручной работы и изделия из шерсти в Бельявисте.', 'Bellavista', 35, 160, 'https://en.wikipedia.org/wiki/Chamanto', 'Chamanto'],
  ['CL', 'valparaiso', 'Valparaiso', 'Valparaíso', 'Вальпараисо', 'music', 'traditional', 'Cueca & Nueva Canción · La Piedra Feliz', 'Chilean Cueca & Valparaíso Live Bars', 'Куэка и бары Вальпараисо', 'Liman şəhərinin canlı musiqisi', 'Port-city bohemian music', 'Богемная музыка порта', 'Valparaisonun təpələrində ənənəvi Cueca rəqs musiqisi, bolero və canlı gitara barları.', 'Traditional Chilean Cueca folk guitar and atmospheric live harbor clubs in Valparaíso.', 'Традиционная чилийская куэка, болеро и живые портовые клубы Вальпараисо.', 'Cerro Alegre', 8, 28, 'https://en.wikipedia.org/wiki/Cueca', 'Valparaíso'],

  // AU
  ['AU', 'melbourne', 'Melburn', 'Melbourne', 'Мельбурн', 'clothing', 'modern', 'Fitzroy & Laneway Dizaynerləri', 'Melbourne Laneway & Akubra Heritage', 'Дизайнеры Мельбурна и шляпы Акубра', 'Avstraliya küçə və merinos modası', 'Australian merino & laneway style', 'Австралийский стиль и меринос', 'Melburnun kiçik küçələrində ekoloji Avstraliya merinos yunu geyimləri və yerli dizaynerlər.', 'Independent Melbourne laneway boutiques, Australian merino knitwear and heritage hats.', 'Уникальные локальные бренды в переулках Мельбурна и одежда из шерсти австралийского мериноса.', 'Fitzroy', 45, 240, 'https://en.wikipedia.org/wiki/Akubra', 'Akubra'],
  ['AU', 'sydney', 'Sidney', 'Sydney', 'Сидней', 'music', 'venue', 'Sydney Opera House & Didgeridoo', 'Sydney Opera House & Indigenous Sound', 'Сиднейская опера и диджериду', 'Dünya səviyyəli akustika', 'Harbourside music icon', 'Символ музыки Австралии', 'Bennelong Point-da dünya konsertləri və yerli aborigen didgeridoo akustik çıxışları.', 'Iconic harbourside concert halls pairing symphony nights with Indigenous didgeridoo.', 'Симфонические и современные концерты в Сиднейской опере и музыка на диджериду.', 'Circular Quay', 25, 160, 'https://www.sydneyoperahouse.com', 'Sydney Opera House'],

  // NZ
  ['NZ', 'wellington', 'Vellinqton', 'Wellington', 'Веллингтон', 'clothing', 'modern', 'Kawakawa Yun & Cuba Street Modası', 'New Zealand Merino & Māori Weaving', 'Меринос Новой Зеландии и ткачество маори', 'Küləyə davamlı yun və küçə stili', 'Fine merino & Cuba St ateliers', 'Новозеландский меринос', 'Yeni Zelandiya merinos yunundan istilik tənzimləyici geyimlər və Cuba Street butikləri.', 'Ultra-fine New Zealand merino wool outdoor layers paired with Cuba Street indie shops.', 'Одежда из тончайшего новозеландского мериноса и независимые бутики на Куба-стрит.', 'Cuba Street', 40, 190, 'https://en.wikipedia.org/wiki/Korowai', 'New Zealand'],
  ['NZ', 'auckland', 'Oklend', 'Auckland', 'Окленд', 'music', 'traditional', 'Māori Waiata, Pūtātara & Indie Səhnə', 'Māori Waiata & Auckland Live Music', 'Песни вайата и живая музыка Окленда', 'Kapa Haka və akustik səhnə', 'Cultural chant & indie venues', 'Культура маори и инди-сцена', 'Ənənəvi Māori vokal və ağac nəfəs alətləri ilə Oklenddə canlı musiqi axşamları.', 'Traditional Māori waiata singing, Kapa Haka chants and vibrant Karangahape Road music bars.', 'Традиционное пение вайата маори, хака и вечерние концертные площадки Окленда.', 'K Road', 15, 45, 'https://en.wikipedia.org/wiki/Waiata', 'Kapa haka'],

  // FJ
  ['FJ', 'suva', 'Suva', 'Suva', 'Сува', 'clothing', 'traditional', 'Fici Bula Köynəyi & Sulu', 'Fijian Bula Shirt & Masi Barkcloth', 'Фиджийская рубашка була и тапа', 'Rəngli tropik çiçək naxışları', 'Relaxed Pacific island wear', 'Островной стиль Фиджи', 'Rəngarəng Bula köynəkləri, rahat sulu ətəyi və ənənəvi Masi ağac qabığı naxışları.', 'Floral Fijian Bula shirts, comfortable sulu wraps and hand-printed Masi barkcloth.', 'Яркие цветочные рубашки була, традиционные саронги сулу и роспись по ткани маси.', 'Victoria Parade', 15, 55, 'https://en.wikipedia.org/wiki/Sulu_(skirt)', 'Tapa cloth'],
  ['FJ', 'suva', 'Suva', 'Suva', 'Сува', 'music', 'traditional', 'Lali Nağarası və Meke Xalq Musiqisi', 'Fijian Meke Chants & Lali Drums', 'Фиджийское пение меке и барабаны лали', 'Gecə vokal harmoniyası', 'Harmonic village song & dance', 'Хоры островов Фиджи', 'Ağac Lali zərb aləti və çoxsəsli Fici kənd xorları ilə axşam Meke nümayişləri.', 'Resonant carved-wood Lali drums and polyphonic Fijian Meke vocal storytelling.', 'Традиционные вырезанные из дерева барабаны лали и многоголосные песни меке.', 'Suva Harbour', 10, 30, 'https://en.wikipedia.org/wiki/Meke', 'Lali (drum)'],

  // PG
  ['PG', 'port-moresby', 'Port Moresbi', 'Port Moresby', 'Порт-Морсби', 'clothing', 'traditional', 'Bilum Toxuma Çanta və Meri Blouse', 'Papua Bilum Bags & Meri Blouses', 'Плетёные сумки билум и блузы мери', 'Əl toxuması milli sənət', 'Hand-looped bilum heritage', 'Уникальное плетение билум', 'Təbii liflərdən həftələrlə əl ilə toxunan rəngarəng Bilum çantaları və gündəlik Meri bluzları.', 'Vibrant hand-looped bilum string bags and airy floral Meri blouses sold at Port Moresby markets.', 'Плетёные вручную традиционные сумки билум и лёгкие цветастые блузы мери.', 'Boroko Craft Market', 15, 70, 'https://en.wikipedia.org/wiki/Bilum', 'Bilum'],
  ['PG', 'port-moresby', 'Port Moresbi', 'Port Moresby', 'Порт-Морсби', 'music', 'traditional', 'Kundu Nağarası və Garamut Ritmi', 'Kundu Hourglass Drums & Sing-Sing', 'Барабаны кунду и ритмы гарамют', 'Qəbilə musiqisi və bambuk nəfəsi', 'Traditional coastal & highland drums', 'Ритмы кунду и бамбуковых флейт', 'Qum saatı formalı Kundu dəri nağaraları və bambuk fleyta musiqisi.', 'Hourglass Kundu drums and wooden Garamut slit-drums performed during cultural Sing-Sing gatherings.', 'Традиционные барабаны кунду в форме песочных часов и ритмы культурных фестивалей.', 'National Museum Stage', 10, 30, 'https://en.wikipedia.org/wiki/Kundu', 'Kundu'],

  // WS
  ['WS', 'apia', 'Apia', 'Apia', 'Апиа', 'clothing', 'traditional', 'Samoa Lavalava & Puletasi', 'Samoan Lavalava & Siapo Tapa', 'Самоанские лавалава и пулетаси', 'Polineziya naxışlı kətan', 'Polynesian island attire', 'Полинезийская одежда', 'Hər kəsin gündəlik geyindiyi rahat Lavalava sarongu və iki hissəli Puletasi geyimi.', 'Traditional patterned Lavalava wrap-skirts and elegant matching Puletasi sets in Apia markets.', 'Повседневные саронги лавалава с полинезийскими узорами и наряды пулетаси.', 'Apia Fugalei Market', 15, 60, 'https://en.wikipedia.org/wiki/Lava-lava', 'Lava-lava'],
  ['WS', 'apia', 'Apia', 'Apia', 'Апиа', 'music', 'traditional', 'Samoa Siva, Pate Zərbi və Xor', 'Samoan Siva Dance & Pate Drums', 'Танцы сива и полинезийские хоры', 'Akustik ukulele və xor səsi', 'Harmonic Polynesian choirs', 'Гармоничные хоры Самоа', 'Bazar günləri kilsə xorları, Pate taxta zərbləri və Ukulele ilə canlı axşamlar.', 'Rich Sunday vocal harmonies, ukulele strumming and traditional Siva music along Apia waterfront.', 'Полинезийские хоровые гармонии, укулеле и деревянные барабаны пате.', 'Apia Waterfront', 0, 25, 'https://en.wikipedia.org/wiki/Music_of_Samoa', 'Samoa'],
];

export const discoverSeedItems: DiscoverSeedItem[] = RAW_DISCOVER.map((r, idx) => ({
  id: `${r[0]}:${r[5]}:${idx}`,
  countryIso2: r[0],
  citySlug: r[1],
  cityName: l(r[2], r[3], r[4]),
  kind: r[5],
  category: r[6],
  title: l(r[7], r[8], r[9]),
  subtitle: l(r[10], r[11], r[12]),
  about: l(r[13], r[14], r[15]),
  area: r[16],
  venue: r[16],
  usdMin: r[17],
  usdMax: r[18],
  website: r[19],
  wikiImageTitle: r[20],
  rating: Number((4.6 + ((idx % 4) * 0.1)).toFixed(1)),
  reviewsCount: 110 + (idx * 29) % 480,
  openNow: idx % 5 !== 0,
}));

// Detailed Local Human Guides across ALL 30 countries (2 distinct guides per country = 60 total)
const FIRST_GUIDES: Record<string, { citySlug: string; city: L; name: string; langs: string[]; exp: number; rate: number; rating: number; reviews: number }> = {
  AZ: { citySlug: 'baku', city: l('Bakı', 'Baku', 'Баку'), name: 'Kamran Əliyev', langs: ['Azərbaycan', 'English', 'Русский'], exp: 6, rate: 18, rating: 4.9, reviews: 184 },
  TR: { citySlug: 'istanbul', city: l('İstanbul', 'Istanbul', 'Стамбул'), name: 'Aysel Dəmir', langs: ['Türkçe', 'Azərbaycan', 'English'], exp: 7, rate: 22, rating: 4.9, reviews: 215 },
  JP: { citySlug: 'tokyo', city: l('Tokio', 'Tokyo', 'Токио'), name: 'Tural Məmmədov', langs: ['Azərbaycan', '日本語', 'English'], exp: 5, rate: 28, rating: 5.0, reviews: 142 },
  FR: { citySlug: 'paris', city: l('Paris', 'Paris', 'Париж'), name: 'Camille Laurent', langs: ['Français', 'English'], exp: 6, rate: 30, rating: 4.9, reviews: 163 },
  ES: { citySlug: 'madrid', city: l('Madrid', 'Madrid', 'Мадрид'), name: 'Diego Navarro', langs: ['Español', 'English'], exp: 5, rate: 24, rating: 4.8, reviews: 118 },
  IT: { citySlug: 'rome', city: l('Roma', 'Rome', 'Рим'), name: 'Giulia Conti', langs: ['Italiano', 'English'], exp: 7, rate: 26, rating: 4.9, reviews: 190 },
  GB: { citySlug: 'london', city: l('London', 'London', 'Лондон'), name: 'Nigar Kərimli', langs: ['Azərbaycan', 'English', 'Русский'], exp: 5, rate: 32, rating: 4.9, reviews: 134 },
  CN: { citySlug: 'shanghai', city: l('Şanxay', 'Shanghai', 'Шанхай'), name: 'Wei Zhang', langs: ['中文', 'English'], exp: 6, rate: 24, rating: 4.9, reviews: 121 },
  TH: { citySlug: 'bangkok', city: l('Banqkok', 'Bangkok', 'Бангкок'), name: 'Niran Srisai', langs: ['ไทย', 'English'], exp: 5, rate: 18, rating: 4.8, reviews: 149 },
  AE: { citySlug: 'dubai', city: l('Dubay', 'Dubai', 'Дубай'), name: 'Fərid Quliyev', langs: ['Azərbaycan', 'English', 'العربية'], exp: 6, rate: 28, rating: 4.9, reviews: 176 },
  EG: { citySlug: 'cairo', city: l('Qahirə', 'Cairo', 'Каир'), name: 'Omar Hassan', langs: ['العربية', 'English'], exp: 8, rate: 16, rating: 4.9, reviews: 158 },
  MA: { citySlug: 'marrakesh', city: l('Mərrakeş', 'Marrakesh', 'Марракеш'), name: 'Salma Benali', langs: ['العربية', 'Français', 'English'], exp: 5, rate: 18, rating: 4.9, reviews: 112 },
  ZA: { citySlug: 'cape-town', city: l('Keyptaun', 'Cape Town', 'Кейптаун'), name: 'Thabo Mokoena', langs: ['English', 'Afrikaans'], exp: 6, rate: 22, rating: 4.8, reviews: 97 },
  TN: { citySlug: 'tunis', city: l('Tunis', 'Tunis', 'Тунис'), name: 'Yasmine Gharbi', langs: ['العربية', 'Français', 'English'], exp: 4, rate: 16, rating: 4.8, reviews: 74 },
  KE: { citySlug: 'nairobi', city: l('Nayrobi', 'Nairobi', 'Найроби'), name: 'Wanjiku Mwangi', langs: ['Swahili', 'English'], exp: 5, rate: 18, rating: 4.9, reviews: 88 },
  US: { citySlug: 'new-york', city: l('Nyu-York', 'New York', 'Нью-Йорк'), name: 'Rəşad Hüseynov', langs: ['Azərbaycan', 'English', 'Русский'], exp: 7, rate: 35, rating: 4.9, reviews: 204 },
  CA: { citySlug: 'toronto', city: l('Toronto', 'Toronto', 'Торонто'), name: 'Leyla Babayeva', langs: ['Azərbaycan', 'English', 'Français'], exp: 5, rate: 28, rating: 4.9, reviews: 129 },
  MX: { citySlug: 'mexico-city', city: l('Mexiko', 'Mexico City', 'Мехико'), name: 'Sofía Morales', langs: ['Español', 'English'], exp: 6, rate: 20, rating: 4.9, reviews: 141 },
  CU: { citySlug: 'havana', city: l('Havana', 'Havana', 'Гавана'), name: 'Mateo Cruz', langs: ['Español', 'English'], exp: 7, rate: 18, rating: 4.8, reviews: 109 },
  DO: { citySlug: 'santo-domingo', city: l('Santo-Dominqo', 'Santo Domingo', 'Санто-Доминго'), name: 'Lucía Reyes', langs: ['Español', 'English'], exp: 4, rate: 18, rating: 4.8, reviews: 82 },
  BR: { citySlug: 'rio-de-janeiro', city: l('Rio-de-Janeyro', 'Rio de Janeiro', 'Рио-де-Жанейро'), name: 'Rafael Silva', langs: ['Português', 'English', 'Español'], exp: 6, rate: 22, rating: 4.9, reviews: 155 },
  AR: { citySlug: 'buenos-aires', city: l('Buenos-Ayres', 'Buenos Aires', 'Буэнос-Айрес'), name: 'Valentina Paz', langs: ['Español', 'English'], exp: 5, rate: 20, rating: 4.9, reviews: 117 },
  PE: { citySlug: 'lima', city: l('Lima', 'Lima', 'Лима'), name: 'Carlos Quispe', langs: ['Español', 'English'], exp: 6, rate: 18, rating: 4.9, reviews: 132 },
  CO: { citySlug: 'bogota', city: l('Boqota', 'Bogotá', 'Богота'), name: 'Andrés Rojas', langs: ['Español', 'English'], exp: 5, rate: 18, rating: 4.8, reviews: 96 },
  CL: { citySlug: 'santiago', city: l('Santyaqo', 'Santiago', 'Сантьяго'), name: 'Francisca Soto', langs: ['Español', 'English'], exp: 5, rate: 22, rating: 4.9, reviews: 89 },
  AU: { citySlug: 'sydney', city: l('Sidney', 'Sydney', 'Сидней'), name: 'Liam Cooper', langs: ['English'], exp: 6, rate: 30, rating: 4.9, reviews: 138 },
  NZ: { citySlug: 'auckland', city: l('Oklend', 'Auckland', 'Окленд'), name: 'Aroha Bennett', langs: ['English', 'Māori'], exp: 5, rate: 26, rating: 4.9, reviews: 94 },
  FJ: { citySlug: 'suva', city: l('Suva', 'Suva', 'Сува'), name: 'Ratu Seru', langs: ['English', 'Fijian'], exp: 5, rate: 16, rating: 4.8, reviews: 67 },
  PG: { citySlug: 'port-moresby', city: l('Port Moresbi', 'Port Moresby', 'Порт-Морсби'), name: 'Kila Vagi', langs: ['English', 'Tok Pisin'], exp: 4, rate: 20, rating: 4.8, reviews: 51 },
  WS: { citySlug: 'apia', city: l('Apia', 'Apia', 'Апиа'), name: 'Tui Malietoa', langs: ['English', 'Samoan'], exp: 5, rate: 16, rating: 4.9, reviews: 62 },
};

const SECOND_GUIDES: Record<string, { citySlug: string; city: L; name: string; langs: string[]; exp: number; rate: number; rating: number; reviews: number }> = {
  AZ: { citySlug: 'sheki', city: l('Şəki', 'Sheki', 'Шеки'), name: 'Günel Rəhimova', langs: ['Azərbaycan', 'Türkçe', 'English'], exp: 4, rate: 15, rating: 4.9, reviews: 92 },
  TR: { citySlug: 'izmir', city: l('İzmir', 'İzmir', 'Измир'), name: 'Murat Kaya', langs: ['Türkçe', 'English', 'Русский'], exp: 5, rate: 18, rating: 4.8, reviews: 108 },
  JP: { citySlug: 'kyoto', city: l('Kioto', 'Kyoto', 'Киото'), name: 'Hana Sato', langs: ['日本語', 'English'], exp: 7, rate: 26, rating: 4.9, reviews: 167 },
  FR: { citySlug: 'lyon', city: l('Lion', 'Lyon', 'Лион'), name: 'Élodie Moreau', langs: ['Français', 'English'], exp: 5, rate: 25, rating: 4.8, reviews: 84 },
  ES: { citySlug: 'barcelona', city: l('Barselona', 'Barcelona', 'Барселона'), name: 'Marc Vila', langs: ['Español', 'Català', 'English'], exp: 6, rate: 24, rating: 4.9, reviews: 152 },
  IT: { citySlug: 'milan', city: l('Milan', 'Milan', 'Милан'), name: 'Matteo Rossi', langs: ['Italiano', 'English'], exp: 5, rate: 26, rating: 4.8, reviews: 104 },
  GB: { citySlug: 'edinburgh', city: l('Edinburq', 'Edinburgh', 'Эдинбург'), name: 'Callum MacLeod', langs: ['English'], exp: 6, rate: 25, rating: 4.9, reviews: 119 },
  CN: { citySlug: 'beijing', city: l('Pekin', 'Beijing', 'Пекин'), name: 'Lin Chen', langs: ['中文', 'English', 'Русский'], exp: 5, rate: 22, rating: 4.9, reviews: 98 },
  TH: { citySlug: 'chiang-mai', city: l('Çianq May', 'Chiang Mai', 'Чиангмай'), name: 'Ploy Kanya', langs: ['ไทย', 'English'], exp: 4, rate: 15, rating: 4.9, reviews: 115 },
  AE: { citySlug: 'abu-dhabi', city: l('Əbu-Dabi', 'Abu Dhabi', 'Абу-Даби'), name: 'Tariq Al Mansoori', langs: ['العربية', 'English'], exp: 5, rate: 26, rating: 4.9, reviews: 91 },
  EG: { citySlug: 'alexandria', city: l('İsgəndəriyyə', 'Alexandria', 'Александрия'), name: 'Nour El-Din', langs: ['العربية', 'English', 'Français'], exp: 5, rate: 15, rating: 4.8, reviews: 76 },
  MA: { citySlug: 'casablanca', city: l('Kasablanka', 'Casablanca', 'Касабланка'), name: 'Karim Tazi', langs: ['العربية', 'Français', 'English'], exp: 6, rate: 18, rating: 4.8, reviews: 88 },
  ZA: { citySlug: 'johannesburg', city: l('Yohannesburq', 'Johannesburg', 'Йоханнесбург'), name: 'Zanele Ndlovu', langs: ['English', 'Zulu'], exp: 4, rate: 20, rating: 4.8, reviews: 64 },
  TN: { citySlug: 'sousse', city: l('Sus', 'Sousse', 'Сус'), name: 'Mehdi Ben Salah', langs: ['العربية', 'Français', 'English'], exp: 5, rate: 14, rating: 4.8, reviews: 59 },
  KE: { citySlug: 'mombasa', city: l('Mombasa', 'Mombasa', 'Момбаса'), name: 'Hassan Omar', langs: ['Swahili', 'English'], exp: 6, rate: 16, rating: 4.9, reviews: 72 },
  US: { citySlug: 'los-angeles', city: l('Los-Anceles', 'Los Angeles', 'Лос-Анджелес'), name: 'Emily Brooks', langs: ['English', 'Español'], exp: 5, rate: 32, rating: 4.8, reviews: 126 },
  CA: { citySlug: 'vancouver', city: l('Vankuver', 'Vancouver', 'Ванкувер'), name: 'Daniel Park', langs: ['English', '한국어'], exp: 6, rate: 28, rating: 4.9, reviews: 103 },
  MX: { citySlug: 'oaxaca', city: l('Oaxaka', 'Oaxaca', 'Оахака'), name: 'Elena Ruiz', langs: ['Español', 'English'], exp: 5, rate: 18, rating: 4.9, reviews: 112 },
  CU: { citySlug: 'varadero', city: l('Varadero', 'Varadero', 'Варадеро'), name: 'Camila Vega', langs: ['Español', 'English'], exp: 4, rate: 16, rating: 4.8, reviews: 68 },
  DO: { citySlug: 'punta-cana', city: l('Punta-Kana', 'Punta Cana', 'Пунта-Кана'), name: 'Carlos Mendoza', langs: ['Español', 'English'], exp: 5, rate: 18, rating: 4.8, reviews: 79 },
  BR: { citySlug: 'sao-paulo', city: l('San-Paulu', 'São Paulo', 'Сан-Паулу'), name: 'Beatriz Costa', langs: ['Português', 'English'], exp: 5, rate: 22, rating: 4.9, reviews: 114 },
  AR: { citySlug: 'mendoza', city: l('Mendosa', 'Mendoza', 'Мендоса'), name: 'Joaquín Pereyra', langs: ['Español', 'English'], exp: 4, rate: 18, rating: 4.9, reviews: 73 },
  PE: { citySlug: 'cusco', city: l('Kusko', 'Cusco', 'Куско'), name: 'Rosa Huamán', langs: ['Español', 'Quechua', 'English'], exp: 7, rate: 16, rating: 4.9, reviews: 147 },
  CO: { citySlug: 'medellin', city: l('Medellin', 'Medellín', 'Медельин'), name: 'Paula Gómez', langs: ['Español', 'English'], exp: 5, rate: 17, rating: 4.9, reviews: 121 },
  CL: { citySlug: 'valparaiso', city: l('Valparaiso', 'Valparaíso', 'Вальпараисо'), name: 'Tomás Fuentes', langs: ['Español', 'English'], exp: 4, rate: 19, rating: 4.8, reviews: 66 },
  AU: { citySlug: 'melbourne', city: l('Melburn', 'Melbourne', 'Мельбурн'), name: 'Orxan Qəhrəmanlı', langs: ['Azərbaycan', 'English'], exp: 4, rate: 28, rating: 4.9, reviews: 95 },
  NZ: { citySlug: 'wellington', city: l('Vellinqton', 'Wellington', 'Веллингтон'), name: 'Sam Taylor', langs: ['English'], exp: 5, rate: 24, rating: 4.8, reviews: 71 },
  FJ: { citySlug: 'nadi', city: l('Nadi', 'Nadi', 'Нади'), name: 'Lani Vaka', langs: ['English', 'Fijian'], exp: 4, rate: 15, rating: 4.8, reviews: 54 },
  PG: { citySlug: 'port-moresby', city: l('Port Moresbi', 'Port Moresby', 'Порт-Морсби'), name: 'Wari Tau', langs: ['English', 'Tok Pisin'], exp: 5, rate: 18, rating: 4.8, reviews: 42 },
  WS: { citySlug: 'apia', city: l('Apia', 'Apia', 'Апиа'), name: 'Sina Fale', langs: ['English', 'Samoan'], exp: 4, rate: 15, rating: 4.9, reviews: 49 },
};

export const localGuideSeeds: LocalGuideSeed[] = Object.keys(FIRST_GUIDES).flatMap((code) => {
  const g1 = FIRST_GUIDES[code];
  const g2 = SECOND_GUIDES[code];
  return [
    {
      id: `${code}-guide-1`,
      countryIso2: code,
      citySlug: g1.citySlug,
      cityName: g1.city,
      name: g1.name,
      role: l('Mədəniyyət və qidalanma bələdçisi', 'Culture & food specialist', 'Гид по культуре и кухне'),
      bio: l(
        `${g1.exp} ildir ${g1.city.az} şəhərində yaşayır. İlk gələn səyahətçilər və köçənlər üçün etiket, halal/yerli mətbəx, SIM kart, ictimai nəqliyyat və təhlükəsiz məhəllə seçimlərində fərdi kömək edir.`,
        `Living in ${g1.city.en} for ${g1.exp} years. Helps newcomers navigate local etiquette, authentic food spots, mobile SIM setup, transit cards and safe neighbourhoods.`,
        `Живёт в городе ${g1.city.ru} уже ${g1.exp} лет. Помогает путешественникам и релокантам разобраться с этикетом, проверенной кухней, связью, транспортом и выбором района.`
      ),
      highlights: {
        az: ['Etiket və yerli qaydalara bələdçilik', 'Sınaqdan keçmiş yerli və doğma mətbəx', 'Hava limanı transferi və ilk gün marşrutu'],
        en: ['Hands-on etiquette & cultural briefing', 'Verified local & familiar restaurants', 'Airport transfer & first-day route help'],
        ru: ['Практика этикета и местных правил', 'Проверенные рестораны и уличная еда', 'Помощь с трансфером и первым днём'],
      },
      languages: g1.langs,
      specialties: ['culture', 'food', 'routes'],
      experienceYears: g1.exp,
      rating: g1.rating,
      reviewsCount: g1.reviews,
      hourlyUsd: g1.rate,
      responseTime: l('~5 dəq ərzində', 'Within ~5 min', 'Около ~5 мин'),
      verified: true,
      online: true,
    },
    {
      id: `${code}-guide-2`,
      countryIso2: code,
      citySlug: g2.citySlug,
      cityName: g2.city,
      name: g2.name,
      role: l('Şəhər, tələbə və expat məsləhətçisi', 'City, student & expat advisor', 'Консультант по переезду и маршрутам'),
      bio: l(
        `${g2.city.az} üzrə ${g2.exp} illik təcrübəyə malik yerli bələdçi. Kirayə mənzil, tələbə yataqxanası, bank hesabı, geyim/alış-veriş məhəllələri və gizli mədəni məkanlar üzrə bələdçilik edir.`,
        `${g2.exp} years guiding visitors and expats in ${g2.city.en}. Specialises in housing tips, student life, shopping streets, live music venues and multi-day itineraries.`,
        `Опыт жизни и сопровождения в городе ${g2.city.ru} — ${g2.exp} лет. Помогает с арендой, студенческими вопросами, лучшими улицами для шопинга и культурной программой.`
      ),
      highlights: {
        az: ['Kirayə, yataqxana və gündəlik məişət dəstəyi', 'Geyim, bazar və musiqi məkanları', 'Fərdi şəhər gəzintisi və büdcə planı'],
        en: ['Housing, student & daily life advice', 'Local fashion streets & music spots', 'Custom walking & transit itineraries'],
        ru: ['Советы по жилью, учёбе и быту', 'Локальный шопинг и музыкальная сцена', 'Индивидуальные маршруты по городу'],
      },
      languages: g2.langs,
      specialties: ['housing', 'student', 'shopping', 'routes'],
      experienceYears: g2.exp,
      rating: g2.rating,
      reviewsCount: g2.reviews,
      hourlyUsd: g2.rate,
      responseTime: l('~10 dəq ərzində', 'Within ~10 min', 'Около ~10 мин'),
      verified: true,
      online: g2.exp >= 5,
    },
  ];
});

export function discoverForCountry(countryIso2: string, kind?: DiscoverKind): DiscoverSeedItem[] {
  return discoverSeedItems.filter((x) => x.countryIso2 === countryIso2 && (!kind || x.kind === kind));
}

export function guidesForCountry(countryIso2: string): LocalGuideSeed[] {
  return localGuideSeeds.filter((x) => x.countryIso2 === countryIso2);
}

export function findLocalGuide(id: string): LocalGuideSeed | undefined {
  return localGuideSeeds.find((x) => x.id === id);
}
