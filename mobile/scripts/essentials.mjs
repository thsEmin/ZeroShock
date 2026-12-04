// Practical facts for the AI guide: emergency numbers, SIM cards, city transport and payments.
// Japan is missing on purpose: its entries are written by hand in the migrations.
//
// Emergency numbers were checked against GOV.UK travel advice on 29 Nov 2026 (each entry cites its page;
// the United Kingdom's are from gov.uk itself). Transport in Rio and Suva was checked the same day. The other
// SIM, transport and payment facts are general knowledge and have NOT been checked one by one: review them.
const LANGS = ['az', 'en', 'ru'];
const COUNTRY = {
  az: { FR: 'Fransa', ES: 'İspaniya', IT: 'İtaliya', TR: 'Türkiyə', GB: 'Böyük Britaniya', AZ: 'Azərbaycan', CN: 'Çin', TH: 'Tailand', AE: 'BƏƏ', EG: 'Misir', MA: 'Mərakeş', ZA: 'Cənubi Afrika', TN: 'Tunis', KE: 'Keniya', US: 'ABŞ', CA: 'Kanada', MX: 'Meksika', CU: 'Kuba', DO: 'Dominikan Respublikası', BR: 'Braziliya', AR: 'Argentina', PE: 'Peru', CO: 'Kolumbiya', CL: 'Çili', AU: 'Avstraliya', NZ: 'Yeni Zelandiya', FJ: 'Fici', PG: 'Papua-Yeni Qvineya', WS: 'Samoa' },
  en: { FR: 'France', ES: 'Spain', IT: 'Italy', TR: 'Türkiye', GB: 'United Kingdom', AZ: 'Azerbaijan', CN: 'China', TH: 'Thailand', AE: 'UAE', EG: 'Egypt', MA: 'Morocco', ZA: 'South Africa', TN: 'Tunisia', KE: 'Kenya', US: 'United States', CA: 'Canada', MX: 'Mexico', CU: 'Cuba', DO: 'Dominican Republic', BR: 'Brazil', AR: 'Argentina', PE: 'Peru', CO: 'Colombia', CL: 'Chile', AU: 'Australia', NZ: 'New Zealand', FJ: 'Fiji', PG: 'Papua New Guinea', WS: 'Samoa' },
  ru: { FR: 'Франция', ES: 'Испания', IT: 'Италия', TR: 'Турция', GB: 'Великобритания', AZ: 'Азербайджан', CN: 'Китай', TH: 'Таиланд', AE: 'ОАЭ', EG: 'Египет', MA: 'Марокко', ZA: 'ЮАР', TN: 'Тунис', KE: 'Кения', US: 'США', CA: 'Канада', MX: 'Мексика', CU: 'Куба', DO: 'Доминиканская Республика', BR: 'Бразилия', AR: 'Аргентина', PE: 'Перу', CO: 'Колумбия', CL: 'Чили', AU: 'Австралия', NZ: 'Новая Зеландия', FJ: 'Фиджи', PG: 'Папуа — Новая Гвинея', WS: 'Самоа' },
};

const gov = (slug) => `https://www.gov.uk/foreign-travel-advice/${slug}/getting-help`;
// [police, ambulance, fire]; one number means all three. `more`: an extra number with its label.
const EXTRA = {
  deaf114: { az: 'Eşitmə məhdudiyyətli şəxslər üçün SMS: 114.', en: 'For deaf people, by SMS: 114.', ru: 'Для людей с нарушением слуха, по SMS: 114.' },
  tourist: (n) => ({ az: `Turist polisi: ${n}.`, en: `Tourist police: ${n}.`, ru: `Туристическая полиция: ${n}.` }),
  mobile112: { az: 'Mobil telefondan bütün hallarda: 112.', en: 'From a mobile phone, for any emergency: 112.', ru: 'С мобильного во всех случаях: 112.' },
  gendarmes: { az: 'Şəhərdən kənarda jandarm: 177.', en: 'Gendarmerie (outside cities): 177.', ru: 'Жандармерия (за городом): 177.' },
  guard: { az: 'Kənd yerlərində Milli Qvardiya: 193.', en: 'National Guard (rural areas): 193.', ru: 'Национальная гвардия (сельская местность): 193.' },
  do: { az: '911 bütün ölkədə işləmir. Santo-Dominqodan kənarda turist polisi: +1 809 200 3500.', en: '911 does not cover the whole country. Outside Santo Domingo, tourist police: +1 809 200 3500.', ru: '911 работает не по всей стране. За пределами Санто-Доминго туристическая полиция: +1 809 200 3500.' },
};
const EMERGENCY = {
  FR: [['17', '15', '18'], gov('france'), { az: `Ümumi nömrə: 112. ${EXTRA.deaf114.az}`, en: `One number for everything: 112. ${EXTRA.deaf114.en}`, ru: `Единый номер: 112. ${EXTRA.deaf114.ru}` }],
  ES: ['112', gov('spain')], IT: [['112', '118', '115'], gov('italy')], TR: ['112', gov('turkey')],
  GB: ['999', 'https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers', { az: '112 də işləyir.', en: '112 works too.', ru: 'Номер 112 тоже работает.' }],
  AZ: [['102', '103', '101'], gov('azerbaijan')], CN: [['110', '120', '119'], gov('china')],
  TH: [['191', '1669', '199'], gov('thailand'), EXTRA.tourist('1155')], AE: [['999', '998', '997'], gov('united-arab-emirates')],
  EG: [['122', '123', '180'], gov('egypt'), EXTRA.tourist('126')], MA: [['190', '150', '150'], gov('morocco'), EXTRA.gendarmes],
  ZA: [['10111', '10177', '10177'], gov('south-africa'), EXTRA.mobile112], TN: [['197', '190', '198'], gov('tunisia'), EXTRA.guard],
  KE: ['999', gov('kenya')], US: ['911', gov('usa')], CA: ['911', gov('canada')], MX: ['911', gov('mexico')],
  CU: [['106', '104', '105'], gov('cuba')], DO: ['911', gov('dominican-republic'), EXTRA.do],
  BR: [['190', '192', '193'], gov('brazil')], AR: [['911', '107', '100'], gov('argentina')], PE: [['105', '106', '116'], gov('peru')],
  CO: [['123', '123', '119'], gov('colombia')], CL: [['133', '131', '132'], gov('chile')],
  AU: ['000', gov('australia')], NZ: ['111', gov('new-zealand')], FJ: ['911', gov('fiji'), { az: 'Yanğınsöndürmə: 910.', en: 'Fire: 910.', ru: 'Пожарные: 910.' }],
  PG: [['112', '111', '110'], gov('papua-new-guinea')], WS: ['911', gov('samoa')],
};

// Operators that sell prepaid SIM cards.
const SIM = {
  FR: ['Orange', 'SFR', 'Bouygues Telecom', 'Free'], ES: ['Movistar', 'Orange', 'Vodafone', 'Yoigo'], IT: ['TIM', 'Vodafone', 'WindTre', 'Iliad'],
  TR: ['Turkcell', 'Vodafone', 'Türk Telekom'], GB: ['EE', 'O2', 'Vodafone', 'Three'], AZ: ['Azercell', 'Bakcell', 'Nar'],
  CN: ['China Mobile', 'China Unicom', 'China Telecom'], TH: ['AIS', 'True'], AE: ['e& (Etisalat)', 'du'], EG: ['Vodafone', 'Orange', 'e& (Etisalat)', 'WE'],
  MA: ['Maroc Telecom', 'Orange', 'inwi'], ZA: ['Vodacom', 'MTN', 'Telkom', 'Cell C'], TN: ['Ooredoo', 'Orange', 'Tunisie Telecom'], KE: ['Safaricom', 'Airtel'],
  US: ['T-Mobile', 'AT&T', 'Verizon'], CA: ['Rogers', 'Bell', 'Telus'], MX: ['Telcel', 'AT&T', 'Movistar'], CU: ['Cubacel (ETECSA)'], DO: ['Claro', 'Altice'],
  BR: ['Vivo', 'Claro', 'TIM'], AR: ['Personal', 'Claro', 'Movistar'], PE: ['Claro', 'Movistar', 'Entel', 'Bitel'], CO: ['Claro', 'Movistar', 'Tigo'], CL: ['Entel', 'Movistar', 'Claro', 'WOM'],
  AU: ['Telstra', 'Optus', 'Vodafone'], NZ: ['One NZ', 'Spark', '2degrees'], FJ: ['Vodafone Fiji', 'Digicel'], PG: ['Digicel', 'Telikom'], WS: ['Vodafone Samoa', 'Digicel'],
};
const SIM_MORE = {
  CN: { az: 'Google, WhatsApp və Instagram Çində bloklanıb; xarici eSIM-də roaminq adətən işləyir.', en: 'Google, WhatsApp and Instagram are blocked in China; roaming on a foreign eSIM usually works.', ru: 'Google, WhatsApp и Instagram в Китае заблокированы; роуминг на иностранной eSIM обычно работает.' },
  AE: { az: 'WhatsApp kimi proqramlarda səsli və video zənglər məhdudlaşdırılıb.', en: 'Voice and video calls in apps such as WhatsApp are restricted.', ru: 'Голосовые и видеозвонки в приложениях вроде WhatsApp ограничены.' },
  TR: { az: 'Xaricdən gətirilən telefon Türkiyə SIM kartı ilə qeydiyyatsız yalnız məhdud müddət işləyir.', en: 'A phone brought from abroad works with a Turkish SIM only for a limited time unless it is registered.', ru: 'Телефон из-за границы работает с турецкой SIM без регистрации лишь ограниченное время.' },
  CU: { az: 'Mobil internet zəifdir, kəsilə bilər; xəritələri əvvəlcədən yükləyin.', en: 'Mobile internet is slow and can drop out; download maps beforehand.', ru: 'Мобильный интернет медленный и прерывается; скачайте карты заранее.' },
};

// City transport: [city in az/en/ru, text in az/en/ru, operator page].
const TRANSIT = {
  FR: [['Paris', 'Paris', 'Париж'], 'Metro, RER, tramvay və avtobusda Navigo Easy kartı və ya telefonda Île-de-France Mobilités tətbiqi işləyir.', 'The Navigo Easy card or the Île-de-France Mobilités phone app works on the metro, RER, trams and buses.', 'Карта Navigo Easy или приложение Île-de-France Mobilités действует в метро, RER, трамваях и автобусах.', 'https://www.ratp.fr/en'],
  ES: [['Madrid', 'Madrid', 'Мадрид'], 'Metro və avtobus gedişləri Tarjeta Multi kartına yüklənir; kartı metro stansiyasındakı avtomatdan almaq olur.', 'Metro and bus trips are loaded onto a Tarjeta Multi card, sold at machines in metro stations.', 'Поездки на метро и автобусе записываются на карту Tarjeta Multi; её продают автоматы на станциях метро.', 'https://www.metromadrid.es/en'],
  IT: [['Roma', 'Rome', 'Рим'], 'ATAC metro, avtobus və tramvayda kontaktsız bank kartı ilə (Tap & Go) ödəmək olur. Kağız bileti minəndə kompostere vurmaq lazımdır.', 'You can pay by contactless bank card (Tap & Go) on ATAC metro, buses and trams. Paper tickets must be validated when you board.', 'В метро, автобусах и трамваях ATAC можно платить бесконтактной картой (Tap & Go). Бумажный билет нужно прокомпостировать.', 'https://www.atac.roma.it/en'],
  TR: [['İstanbul', 'Istanbul', 'Стамбул'], 'Metro, tramvay, avtobus, Marmaray və gəmidə İstanbulkart işləyir. Kartı stansiyalardakı sarı avtomatlardan alıb balansını artırmaq olur.', 'İstanbulkart works on the metro, trams, buses, Marmaray and ferries. Buy and top it up at machines in stations.', 'İstanbulkart действует в метро, трамваях, автобусах, Marmaray и на паромах. Её покупают и пополняют в автоматах на станциях.', 'https://www.istanbulkart.istanbul/'],
  GB: [['London', 'London', 'Лондон'], 'Metroda və avtobusda kontaktsız bank kartı və ya Oyster kartı ilə ödəyin. Avtobusda nağd pul götürülmür. Metroda həm girişdə, həm çıxışda kartı yaxınlaşdırın.', 'Pay with a contactless bank card or an Oyster card on the Tube and buses. Buses take no cash. On the Tube, tap both in and out.', 'В метро и автобусах платите бесконтактной картой или Oyster. Наличные в автобусах не берут. В метро прикладывайте карту на входе и выходе.', 'https://tfl.gov.uk/'],
  AZ: [['Bakı', 'Baku', 'Баку'], 'Metro və avtobusda BakıKart işləyir; kartı stansiyalardakı avtomatlardan alıb balansını artırın.', 'BakıKart works on the metro and buses; buy and top it up at machines in stations.', 'BakıKart действует в метро и автобусах; купите и пополните её в автоматах на станциях.', 'https://www.bakikart.az/'],
  CN: [['Pekin', 'Beijing', 'Пекин'], 'Metro və avtobusda Yikatong kartı və ya Alipay-dəki nəqliyyat QR kodu işləyir. Metroya girəndə çantalar yoxlanır.', 'A Yikatong card or the transport QR code in Alipay works on the metro and buses. Bags are screened at metro entrances.', 'В метро и автобусах действует карта Yikatong или транспортный QR-код в Alipay. На входе в метро проверяют сумки.', 'https://www.bjsubway.com/en/'],
  TH: [['Banqkok', 'Bangkok', 'Бангкок'], 'BTS Skytrain və MRT ayrı sistemlərdir: BTS-də Rabbit kartı, MRT-də kontaktsız bank kartı işləyir. Taksidə sayğacı açmağı xahiş edin.', 'BTS Skytrain and MRT are separate systems: use a Rabbit card on BTS and a contactless bank card on MRT. Ask taxi drivers to use the meter.', 'BTS Skytrain и MRT — разные системы: в BTS карта Rabbit, в MRT бесконтактная банковская карта. В такси просите включить счётчик.', 'https://www.bts.co.th/eng/'],
  AE: [['Dubay', 'Dubai', 'Дубай'], 'Metro, tramvay və avtobusda Nol kartı lazımdır. Metroda yemək və içmək qadağandır, qadınlar və uşaqlar üçün ayrıca vaqon var.', 'You need a Nol card on the metro, tram and buses. Eating and drinking on the metro is forbidden, and there is a carriage for women and children.', 'В метро, трамвае и автобусах нужна карта Nol. Есть и пить в метро запрещено; есть вагон для женщин и детей.', 'https://www.rta.ae/'],
  EG: [['Qahirə', 'Cairo', 'Каир'], 'Metro biletini stansiyadakı kassadan alın və çıxışa qədər saxlayın. Bəzi vaqonlar yalnız qadınlar üçündür. Uber və Careem geniş yayılıb.', 'Buy metro tickets at the station window and keep them until you exit. Some carriages are for women only. Uber and Careem are widely used.', 'Билет в метро покупают в кассе станции; храните его до выхода. Часть вагонов только для женщин. Распространены Uber и Careem.', null],
  MA: [['Marrakeş', 'Marrakesh', 'Марракеш'], 'Şəhərdə metro yoxdur. Avtobuslar və kiçik taksilər (petit taxi) var; taksidə sayğacı açmağı xahiş edin və ya qiyməti əvvəlcədən razılaşdırın.', 'There is no metro. Use buses or small taxis (petit taxi); ask for the meter or agree the fare first.', 'Метро нет. Есть автобусы и маленькие такси (petit taxi); просите включить счётчик или договоритесь о цене заранее.', null],
  ZA: [['Keyptaun', 'Cape Town', 'Кейптаун'], 'MyCiTi avtobuslarında myconnect kartı lazımdır, nağd pul götürülmür. Axşamlar tətbiqlə taksi (Uber, Bolt) daha təhlükəsizdir.', 'MyCiTi buses need a myconnect card and take no cash. After dark, app taxis (Uber, Bolt) are safer.', 'В автобусах MyCiTi нужна карта myconnect, наличные не берут. Вечером безопаснее такси через приложение (Uber, Bolt).', 'https://www.myciti.org.za/'],
  TN: [['Tunis', 'Tunis', 'Тунис'], 'Şəhərdə yüngül metro (tramvay) və sahil boyu TGM qatarı işləyir; biletləri dayanacaqdakı kassadan alın. Sarı taksilər sayğacla işləyir.', 'A light metro (tram) and the TGM coastal train run in the city; buy tickets at the stop. Yellow taxis use meters.', 'В городе ходят лёгкое метро (трамвай) и прибрежный поезд TGM; билеты продают в кассах на остановках. Жёлтые такси ездят по счётчику.', null],
  KE: [['Nayrobi', 'Nairobi', 'Найроби'], 'Əsas nəqliyyat matatu mikroavtobuslarıdır. Tətbiqlə taksi (Uber, Bolt) daha rahatdır; ödəniş üçün M-Pesa geniş işlənir.', 'Matatu minibuses are the main transport. App taxis (Uber, Bolt) are easier; M-Pesa is widely used to pay.', 'Основной транспорт — маршрутки матату. Удобнее такси через приложение (Uber, Bolt); часто платят через M-Pesa.', null],
  US: [['Nyu-York', 'New York', 'Нью-Йорк'], 'Metro və avtobusda OMNY: kontaktsız bank kartını və ya telefonu yaxınlaşdırın. Metro gecə-gündüz işləyir.', 'OMNY on the subway and buses: tap a contactless bank card or phone. The subway runs around the clock.', 'OMNY в метро и автобусах: приложите бесконтактную карту или телефон. Метро работает круглосуточно.', 'https://omny.info/'],
  CA: [['Toronto', 'Toronto', 'Торонто'], 'TTC metro, tramvay və avtobusunda PRESTO kartı və ya kontaktsız bank kartı işləyir.', 'A PRESTO card or contactless bank card works on TTC subways, streetcars and buses.', 'В метро, трамваях и автобусах TTC действует карта PRESTO или бесконтактная банковская карта.', 'https://www.ttc.ca/'],
  MX: [['Mexiko', 'Mexico City', 'Мехико'], 'Metro və Metrobús-da Movilidad Integrada kartı işləyir; kartı stansiyada alıb balansını artırın. Pik saatlarda ön vaqonlar qadınlar və uşaqlar üçündür.', 'The Movilidad Integrada card works on the metro and Metrobús; buy and top it up in stations. At rush hour the front cars are for women and children.', 'В метро и Metrobús действует карта Movilidad Integrada; её покупают и пополняют на станциях. В часы пик передние вагоны для женщин и детей.', 'https://www.metro.cdmx.gob.mx/'],
  CU: [['Havana', 'Havana', 'Гавана'], 'Metro yoxdur. Marşrut taksiləri (almendrón) və adi taksilər var; qiyməti minməzdən əvvəl razılaşdırın, nağd pul götürün.', 'There is no metro. Use shared taxis (almendrones) or regular taxis; agree the fare before getting in and carry cash.', 'Метро нет. Есть маршрутные такси (almendrón) и обычные; договоритесь о цене заранее и берите наличные.', null],
  DO: [['Santo-Dominqo', 'Santo Domingo', 'Санто-Доминго'], 'Metro və kanat yolunda (Teleférico) eyni doldurulan kart işləyir; kartı stansiyadan alın. Axşamlar tətbiqlə taksi daha təhlükəsizdir.', 'The metro and the cable car (Teleférico) share a rechargeable card sold in stations. After dark, app taxis are safer.', 'В метро и на канатной дороге (Teleférico) действует одна пополняемая карта, её продают на станциях. Вечером безопаснее такси через приложение.', null],
  BR: [['Rio-de-Janeyro', 'Rio de Janeiro', 'Рио-де-Жанейро'], 'Şəhər avtobusu, BRT və VLT-də Jaé kartı işləyir, avtobusda nağd pul götürülmür; kontaktsız bank kartı ilə ödəniş də tədricən qoşulur. MetrôRio turniketlərində kontaktsız bank kartı ilə ödəmək olur.', 'City buses, BRT and VLT use the Jaé card and buses take no cash; contactless bank cards are being added too. MetrôRio gates take contactless bank cards.', 'В автобусах, BRT и VLT действует карта Jaé, наличные в автобусах не берут; постепенно вводят и оплату бесконтактной картой. На турникетах MetrôRio можно платить бесконтактной картой.', 'https://en.prefeitura.rio/cidade/cartao-jae-sera-obrigatorio-nos-transportes-municipais-a-partir-deste-sabado-02-08/'],
  AR: [['Buenos-Ayres', 'Buenos Aires', 'Буэнос-Айрес'], 'Metro (Subte), avtobus (colectivo) və şəhərətrafı qatarda SUBE kartı işləyir; kartı köşklərdən alıb balansını artırın.', 'The SUBE card works on the metro (Subte), buses (colectivos) and commuter trains; buy and top it up at kiosks.', 'В метро (Subte), автобусах (colectivo) и пригородных поездах действует карта SUBE; её покупают и пополняют в киосках.', 'https://www.argentina.gob.ar/sube'],
  PE: [['Lima', 'Lima', 'Лима'], 'Metropolitano avtobusu və metronun 1-ci xətti (Línea 1) ayrı doldurulan kartlarla işləyir. Küçə taksisi əvəzinə tətbiqlə taksi seçin.', 'The Metropolitano bus and metro Line 1 (Línea 1) use separate rechargeable cards. Choose app taxis over street taxis.', 'Автобус Metropolitano и линия метро Línea 1 используют разные пополняемые карты. Вместо уличных такси выбирайте приложение.', null],
  CO: [['Boqota', 'Bogotá', 'Богота'], 'TransMilenio və SITP avtobuslarında tullave kartı işləyir; kartı stansiyalardan alın. Çantanıza diqqət edin.', 'The tullave card works on TransMilenio and SITP buses; buy it in stations. Watch your bag.', 'В автобусах TransMilenio и SITP действует карта tullave; её продают на станциях. Следите за сумкой.', 'https://www.transmilenio.gov.co/'],
  CL: [['Santyaqo', 'Santiago', 'Сантьяго'], 'Metro və şəhər avtobuslarında Bip! kartı işləyir, avtobusda nağd pul götürülmür. Kartı metro stansiyasından alın.', 'The Bip! card works on the metro and city buses; buses take no cash. Buy it in metro stations.', 'В метро и городских автобусах действует карта Bip!, наличные в автобусах не берут. Карту продают на станциях метро.', 'https://www.metro.cl/'],
  AU: [['Sidney', 'Sydney', 'Сидней'], 'Qatar, metro, avtobus, bərə və tramvayda kontaktsız bank kartı və ya Opal kartı işləyir. Girişdə və çıxışda kartı yaxınlaşdırın.', 'A contactless bank card or an Opal card works on trains, metro, buses, ferries and light rail. Tap on and off.', 'В поездах, метро, автобусах, паромах и трамваях действует бесконтактная карта или Opal. Прикладывайте её на входе и выходе.', 'https://transportnsw.info/'],
  NZ: [['Oklend', 'Auckland', 'Окленд'], 'Avtobus, qatar və bərədə AT HOP kartı və ya kontaktsız bank kartı işləyir; avtobusda nağd pul götürülmür.', 'An AT HOP card or contactless bank card works on buses, trains and ferries; buses take no cash.', 'В автобусах, поездах и на паромах действует карта AT HOP или бесконтактная карта; наличные в автобусах не берут.', 'https://at.govt.nz/'],
  FJ: [['Suva', 'Suva', 'Сува'], 'Avtobuslarda nağd pul götürülmür: balansı olan eTransport kartı və ya e-Ticketing tətbiqindəki QR kod lazımdır. Kartı Vodafone nöqtələrindən soruşun. Taksilər geniş yayılıb.', 'Buses take no cash: you need an eTransport card with credit or a QR code in the e-Ticketing app. Ask for the card at Vodafone outlets. Taxis are common.', 'Наличные в автобусах не берут: нужна карта eTransport с балансом или QR-код в приложении e-Ticketing. Карту спрашивайте в точках Vodafone. Такси распространены.', 'https://vodafone.com.fj/personal/products-services/etransport/faqs'],
  PG: [['Port-Morsbi', 'Port Moresby', 'Порт-Морсби'], 'İctimai mikroavtobuslar (PMV) turistlər üçün təhlükəsiz sayılmır. Oteldən transfer və ya etibarlı taksi sifariş edin.', 'Public minibuses (PMVs) are not considered safe for visitors. Book a hotel transfer or a trusted taxi.', 'Общественные микроавтобусы (PMV) небезопасны для туристов. Заказывайте трансфер от отеля или проверенное такси.', gov('papua-new-guinea').replace('getting-help', 'safety-and-security')],
  WS: [['Apia', 'Apia', 'Апиа'], 'Rəngli avtobuslarda nağd ödəyirsiniz, bazar günü demək olar ki, işləmirlər. Taksidə sayğac yoxdur, qiyməti əvvəlcədən razılaşdırın.', 'Colourful buses take cash and hardly run on Sundays. Taxis have no meters, so agree the fare first.', 'В разноцветных автобусах платят наличными, по воскресеньям они почти не ходят. В такси нет счётчиков — договоритесь о цене заранее.', null],
};

const PAY = {
  cards: { az: 'Kart demək olar ki, hər yerdə keçir, kontaktsız ödəniş adi haldır. Kiçik xərclər üçün yanınızda az miqdarda nağd pul ({cur}) saxlayın.', en: 'Cards are accepted almost everywhere and contactless is normal. Keep a little cash ({cur}) for small purchases.', ru: 'Карты принимают почти везде, бесконтактная оплата обычна. На мелкие расходы держите немного наличных ({cur}).' },
  mixed: { az: 'Otel, mağaza və restoranların çoxunda kart keçir, bazar, taksi və kiçik yerlərdə nağd pul ({cur}) lazımdır. Bankomatı bankın içində seçin.', en: 'Cards work in most hotels, shops and restaurants; markets, taxis and small places need cash ({cur}). Prefer ATMs inside banks.', ru: 'Карты принимают в большинстве отелей, магазинов и ресторанов; на рынках, в такси и небольших местах нужны наличные ({cur}). Выбирайте банкоматы внутри банков.' },
  cash: { az: 'Nağd pul ({cur}) əsasdır; kart əsasən otellərdə və böyük yerlərdə keçir. Paytaxtdan kənara çıxmazdan əvvəl nağd pul götürün.', en: 'Cash ({cur}) is the norm; cards work mainly in hotels and larger places. Withdraw cash before leaving the main city.', ru: 'В основном платят наличными ({cur}); карты принимают в отелях и крупных местах. Снимите наличные до выезда из главного города.' },
};
const PAYMENT = {
  FR: ['cards', 'EUR'], ES: ['cards', 'EUR'], IT: ['cards', 'EUR'], TR: ['mixed', 'TRY'], GB: ['cards', 'GBP'], AZ: ['mixed', 'AZN'], CN: ['mixed', 'CNY'], TH: ['mixed', 'THB'],
  AE: ['cards', 'AED'], EG: ['mixed', 'EGP'], MA: ['mixed', 'MAD'], ZA: ['cards', 'ZAR'], TN: ['mixed', 'TND'], KE: ['mixed', 'KES'], US: ['cards', 'USD'], CA: ['cards', 'CAD'], MX: ['mixed', 'MXN'],
  CU: ['cash', 'CUP'], DO: ['mixed', 'DOP'], BR: ['cards', 'BRL'], AR: ['mixed', 'ARS'], PE: ['mixed', 'PEN'], CO: ['mixed', 'COP'], CL: ['cards', 'CLP'], AU: ['cards', 'AUD'], NZ: ['cards', 'NZD'],
  FJ: ['mixed', 'FJD'], PG: ['cash', 'PGK'], WS: ['cash', 'WST'],
};
const PAY_MORE = {
  CN: { az: 'Ən çox Alipay və WeChat Pay ilə ödənir; xarici kartı əvvəlcədən bu tətbiqlərə bağlayın.', en: 'Most people pay with Alipay or WeChat Pay; link a foreign card to these apps before you go.', ru: 'Чаще всего платят через Alipay и WeChat Pay; привяжите иностранную карту к приложению заранее.' },
  KE: { az: 'M-Pesa mobil ödənişi çox yayılıb.', en: 'M-Pesa mobile payments are very common.', ru: 'Очень распространены мобильные платежи M-Pesa.' },
  CU: { az: 'Xarici kartla bankomatdan pul çıxarmaq olmur; bütün səfərə çatacaq nağd pul aparın.', en: 'International cards cannot withdraw from ATMs; bring enough cash for the whole trip.', ru: 'Снять деньги в банкомате по иностранной карте нельзя; возьмите наличные на всю поездку.' },
  BR: { az: 'Yerlilər ən çox Pix ilə ödəyir, amma kart da hər yerdə keçir.', en: 'Locals mostly use Pix, but cards work widely too.', ru: 'Местные чаще платят через Pix, но карты тоже принимают повсюду.' },
};
const PAY_SOURCE = { CU: gov('cuba').replace('/getting-help', ''), CN: gov('china').replace('/getting-help', '') };

// --- Everyday basics: power plugs, tap water, driving. General knowledge, NOT checked one by one: review them.
// These also cover Japan, which has no other generated entries.
COUNTRY.az.JP = 'Yaponiya'; COUNTRY.en.JP = 'Japan'; COUNTRY.ru.JP = 'Япония';

// [plug types, voltage, frequency in Hz]
const PLUGS = {
  FR: ['C, E', '230', 50], ES: ['C, F', '230', 50], IT: ['C, F, L', '230', 50], TR: ['C, F', '230', 50], GB: ['G', '230', 50],
  AZ: ['C, F', '220', 50], CN: ['A, C, I', '220', 50], TH: ['A, B, C, O', '220', 50], AE: ['G (C, D)', '230', 50], EG: ['C, F', '220', 50],
  MA: ['C, E', '220', 50], ZA: ['M, N (C)', '230', 50], TN: ['C, E', '230', 50], KE: ['G', '240', 50], US: ['A, B', '120', 60],
  CA: ['A, B', '120', 60], MX: ['A, B', '127', 60], CU: ['A, B, C, L', '110/220', 60], DO: ['A, B', '120', 60], BR: ['N (C)', '127/220', 60],
  AR: ['I (C)', '220', 50], PE: ['A, C', '220', 60], CO: ['A, B', '110', 60], CL: ['C, L', '220', 50], AU: ['I', '230', 50],
  NZ: ['I', '230', 50], FJ: ['I', '240', 50], PG: ['I', '240', 50], WS: ['I', '230', 50], JP: ['A, B', '100', '50/60'],
};
const PLUG_MORE = {
  BR: { az: 'Gərginlik şəhərdən asılıdır: bəzi yerlərdə 127 V, bəzilərində 220 V.', en: 'Voltage depends on the city: 127 V in some, 220 V in others.', ru: 'Напряжение зависит от города: где-то 127 В, где-то 220 В.' },
  CU: { az: 'Otellərdə həm 110 V, həm 220 V rozetka ola bilər; cihazı qoşmazdan əvvəl yazıya baxın.', en: 'Hotels may have both 110 V and 220 V sockets; check the label before plugging in.', ru: 'В отелях бывают розетки и на 110 В, и на 220 В; смотрите надпись перед подключением.' },
  JP: { az: 'Şərqdə (Tokio) 50 Hz, qərbdə (Osaka, Kioto) 60 Hz-dir.', en: 'The east (Tokyo) uses 50 Hz, the west (Osaka, Kyoto) 60 Hz.', ru: 'На востоке (Токио) 50 Гц, на западе (Осака, Киото) 60 Гц.' },
};

// safe: drink from the tap. city: treated in big cities, but many drink bottled. bottled: don't drink tap water.
const WATER = {
  FR: 'safe', ES: 'safe', IT: 'safe', GB: 'safe', US: 'safe', CA: 'safe', AU: 'safe', NZ: 'safe', JP: 'safe',
  TR: 'city', AE: 'city', ZA: 'city', AR: 'city', CL: 'city', CO: 'city', BR: 'city',
  AZ: 'bottled', CN: 'bottled', TH: 'bottled', EG: 'bottled', MA: 'bottled', TN: 'bottled', KE: 'bottled', MX: 'bottled',
  CU: 'bottled', DO: 'bottled', PE: 'bottled', FJ: 'bottled', PG: 'bottled', WS: 'bottled',
};
const WATER_TEXT = {
  safe: {
    az: 'Kran suyunu içmək olar. Restoranda pulsuz kran suyu istəyə bilərsiniz.',
    en: 'Tap water is safe to drink. In restaurants you can usually ask for free tap water.',
    ru: 'Водопроводную воду можно пить. В ресторане обычно можно попросить бесплатную воду из-под крана.',
  },
  city: {
    az: 'Böyük şəhərlərdə kran suyu təmizlənir, amma çoxları butulka suyu və ya süzülmüş su içir; otelinizdən soruşun. Şəhərdən kənarda butulka suyu alın.',
    en: 'Tap water in big cities is treated, but many people drink bottled or filtered water; ask at your hotel. Outside the cities, buy bottled water.',
    ru: 'В крупных городах водопроводную воду очищают, но многие пьют бутилированную или фильтрованную; уточните в отеле. За городом покупайте бутилированную воду.',
  },
  bottled: {
    az: 'Kran suyunu içməyin: butulka suyu və ya qaynadılmış su için, mədəniz həssasdırsa, dişlərinizi də bu su ilə fırçalayın. Kiçik yerlərdə buza və çiy salatlara diqqət edin.',
    en: 'Don’t drink tap water: use bottled or boiled water, also for brushing your teeth if your stomach is sensitive. Be careful with ice and raw salads in small places.',
    ru: 'Не пейте воду из-под крана: пейте бутилированную или кипячёную, при чувствительном желудке чистите ею и зубы. В небольших заведениях осторожнее со льдом и сырыми салатами.',
  },
};

const DRIVES_LEFT = new Set(['GB', 'TH', 'ZA', 'KE', 'AU', 'NZ', 'FJ', 'PG', 'WS', 'JP']);
const DRIVE_TEXT = {
  right: { az: 'Maşınlar yolun sağ tərəfi ilə hərəkət edir.', en: 'Traffic drives on the right.', ru: 'Движение правостороннее.' },
  left: {
    az: 'Maşınlar yolun sol tərəfi ilə hərəkət edir: küçəni keçəndə əvvəlcə sağa baxın.',
    en: 'Traffic drives on the left: when crossing the street, look right first.',
    ru: 'Движение левостороннее: переходя улицу, сначала смотрите направо.',
  },
  rental: {
    az: 'Maşın icarəyə götürmək üçün adətən öz sürücülük vəsiqəniz və beynəlxalq sürücülük vəsiqəsi lazımdır; şərtləri icarə şirkətindən dəqiqləşdirin.',
    en: 'To rent a car you usually need your own driving licence and an International Driving Permit; confirm the terms with the rental company.',
    ru: 'Для аренды машины обычно нужны ваши права и международное водительское удостоверение; условия уточняйте в прокатной компании.',
  },
};
const DRIVE_MORE = {
  CN: {
    az: 'Çin xarici və beynəlxalq sürücülük vəsiqəsini qəbul etmir, Çin vəsiqəsi lazımdır. Metro, DiDi taksisi və ya sürücülü maşın daha rahatdır.',
    en: 'China does not accept foreign or international licences; you need a Chinese one. The metro, DiDi taxis or a car with a driver are easier.',
    ru: 'Китай не признаёт иностранные и международные права, нужны китайские. Удобнее метро, такси DiDi или машина с водителем.',
  },
  PG: {
    az: 'Turistlərə özləri maşın sürmək tövsiyə olunmur; sürücülü maşın sifariş edin.',
    en: 'Driving yourself is not recommended for visitors; book a car with a driver.',
    ru: 'Самостоятельно водить туристам не рекомендуют; заказывайте машину с водителем.',
  },
};

const T = {
  emergency: { az: 'təcili nömrələr', en: 'emergency numbers', ru: 'экстренные номера' },
  sim: { az: 'SIM kart və eSIM', en: 'SIM cards and eSIM', ru: 'SIM-карты и eSIM' },
  transit: { az: 'ictimai nəqliyyat, metro və avtobus', en: 'public transport, metro and bus tickets', ru: 'общественный транспорт, метро и автобус' },
  payments: { az: 'nağd pul və kartla ödəniş', en: 'cash and cards', ru: 'наличные и карты' },
  plugs: { az: 'elektrik rozetkası, adapter və gərginlik', en: 'power plugs, sockets, adapters and voltage', ru: 'розетки, переходники и напряжение' },
  water: { az: 'kran suyu və içməli su', en: 'tap water and drinking water', ru: 'водопроводная и питьевая вода' },
  driving: { az: 'maşın sürmək, maşın icarəsi və hərəkət tərəfi', en: 'driving, car rental and which side of the road', ru: 'вождение, аренда машины и сторона движения' },
};

function plugText(country, lang) {
  const [types, volts, hz] = PLUGS[country];
  const text = {
    az: `Rozetka tipləri: ${types}. Gərginlik: ${volts} V, ${hz} Hz. Rozetkanız fərqlidirsə, adapter götürün. Telefon və noutbuk adapterlərinin çoxu 100–240 V ilə işləyir (üstündəki yazıya baxın), amma fen və ütü kimi cihazlar işləməyə bilər.`,
    en: `Plug types: ${types}. Voltage: ${volts} V, ${hz} Hz. If your plugs are different, bring an adapter. Most phone and laptop chargers work on 100–240 V (check the label), but hair dryers and irons may not.`,
    ru: `Типы розеток: ${types}. Напряжение: ${volts} В, ${hz} Гц. Если вилки у вас другие, возьмите переходник. Большинство зарядок для телефона и ноутбука работают от 100–240 В (смотрите надпись), а фен или утюг могут не подойти.`,
  }[lang];
  return [text, PLUG_MORE[country]?.[lang]].filter(Boolean).join(' ');
}

function drivingText(country, lang) {
  const side = DRIVE_TEXT[DRIVES_LEFT.has(country) ? 'left' : 'right'][lang];
  const more = DRIVE_MORE[country]?.[lang];
  return [side, more ? null : DRIVE_TEXT.rental[lang], more].filter(Boolean).join(' ');
}

function emergencyText(n, more, lang) {
  const one = typeof n === 'string';
  const text = {
    az: one ? `Polis, təcili tibbi yardım və yanğınsöndürmə: ${n}.` : `Polis: ${n[0]}. Təcili tibbi yardım: ${n[1]}. Yanğınsöndürmə: ${n[2]}.`,
    en: one ? `Police, ambulance and fire: ${n}.` : `Police: ${n[0]}. Ambulance: ${n[1]}. Fire: ${n[2]}.`,
    ru: one ? `Полиция, скорая помощь и пожарные: ${n}.` : `Полиция: ${n[0]}. Скорая помощь: ${n[1]}. Пожарные: ${n[2]}.`,
  }[lang];
  const embassy = { az: 'Səfirliyin nömrəsini telefonunuzda saxlayın.', en: 'Save your embassy’s number too.', ru: 'Сохраните и номер посольства.' }[lang];
  return [text, more?.[lang], embassy].filter(Boolean).join(' ');
}

function simText(country, lang) {
  const ops = SIM[country].join(', ');
  const text = {
    az: `Operatorlar: ${ops}. SIM kartı hava limanından və operatorun mağazasından almaq olur, pasportu yanınızda saxlayın. eSIM-i yola çıxmazdan əvvəl onlayn almaq olar; telefonunuzun eSIM dəstəklədiyini yoxlayın. Qiymət və şərtləri operatorun saytında dəqiqləşdirin.`,
    en: `Operators: ${ops}. Buy a SIM at the airport or in an operator's shop and bring your passport. You can buy an eSIM online before you travel; check that your phone supports it. Confirm prices and terms on the operator's website.`,
    ru: `Операторы: ${ops}. SIM-карту можно купить в аэропорту или салоне оператора, возьмите паспорт. eSIM можно купить онлайн до поездки; проверьте, что телефон её поддерживает. Цены и условия уточняйте на сайте оператора.`,
  }[lang];
  return [text, SIM_MORE[country]?.[lang]].filter(Boolean).join(' ');
}

/** One row per country, topic and language. */
export function essentialChunks() {
  const rows = [];
  for (const country of Object.keys(EMERGENCY)) {
    for (const lang of LANGS) {
      const name = COUNTRY[lang][country];
      const add = (topic, place, text, source_url) =>
        rows.push({ country_iso2: country, home_iso2: null, lang, topic, title: `${place}: ${T[topic][lang]}`, text, source_url, source_key: `essentials:${country}:${topic}:${lang}` });
      const [numbers, source, more] = EMERGENCY[country];
      add('emergency', name, emergencyText(numbers, more, lang), source);
      add('sim', name, simText(country, lang), null);
      const [cities, az, en, ru, url] = TRANSIT[country];
      add('transit', cities[LANGS.indexOf(lang)], { az, en, ru }[lang], url);
      const [level, currency] = PAYMENT[country];
      add('payments', name, [PAY[level][lang].replace('{cur}', currency), PAY_MORE[country]?.[lang]].filter(Boolean).join(' '), PAY_SOURCE[country] ?? null);
    }
  }
  for (const country of Object.keys(PLUGS)) {
    for (const lang of LANGS) {
      const name = COUNTRY[lang][country];
      const add = (topic, text) =>
        rows.push({ country_iso2: country, home_iso2: null, lang, topic, title: `${name}: ${T[topic][lang]}`, text, source_url: null, source_key: `essentials:${country}:${topic}:${lang}` });
      add('plugs', plugText(country, lang));
      add('water', WATER_TEXT[WATER[country]][lang]);
      add('driving', drivingText(country, lang));
    }
  }
  return rows;
}
