import type { Language } from '../i18n/strings';

export type LegalKind = 'terms' | 'privacy';

export type LegalSection = {
  heading: Record<Language, string>;
  paragraphs: Record<Language, string[]>;
};

export type LegalDocument = {
  intro: Record<Language, string>;
  sections: LegalSection[];
};

export const legalDocs: Record<LegalKind, LegalDocument> = {
  terms: {
    intro: {
      az: 'Bu İstifadə şərtləri ZeroShock mobil və veb tətbiqindən istifadə qaydalarını müəyyən edir. Tətbiqdən hesabla və ya qonaq rejimində istifadə etməklə bu şərtləri qəbul etmiş olursunuz.',
      en: 'These Terms of Use govern your access to and use of the ZeroShock mobile and web application. By using the app with an account or as a guest, you agree to these terms.',
      ru: 'Настоящие Условия использования регулируют порядок доступа и использования мобильного и веб-приложения ZeroShock. Используя приложение с аккаунтом или в гостевом режиме, вы принимаете эти условия.',
    },
    sections: [
      {
        heading: {
          az: '1. Xidmətin məqsədi',
          en: '1. Purpose of the Service',
          ru: '1. Назначение сервиса',
        },
        paragraphs: {
          az: [
            'ZeroShock səyahət edən və ya xaricə köçən istifadəçilər üçün mədəniyyət müqayisələri, davranış qaydaları, mətbəx və restoran tövsiyələri, səfər tarixlərinə uyğun tədbirlər, marşrut planlaşdırıcısı və 24/7 AI bələdçi xidməti təqdim edir.',
            'Tətbiq məlumat və planlaşdırma köməkçisidir; turizm agentliyi, bilet kassası, hüquq bürosu və ya tibbi xidmət kimi fəaliyyət göstərmir.',
          ],
          en: [
            'ZeroShock provides cultural comparisons, local etiquette guidance, restaurant and cuisine discovery, trip-matched event recommendations, route optimization, and a 24/7 AI guide for travelers and relocators.',
            'The app acts solely as an informational and planning companion; it does not operate as a travel agency, ticket seller, legal firm, or medical provider.',
          ],
          ru: [
            'ZeroShock предоставляет путешественникам и переезжающим культурные сравнения, правила этикета, рекомендации ресторанов и кухни, подборку событий по датам поездки, планировщик маршрутов и AI-гида 24/7.',
            'Приложение является исключительно информационным помощником и не выступает туроператором, билетной кассой, юридической или медицинской организацией.',
          ],
        },
      },
      {
        heading: {
          az: '2. Məlumatların dəqiqliyi və məsuliyyətin məhdudlaşdırılması',
          en: '2. Accuracy of Information & Disclaimers',
          ru: '2. Точность информации и отказ от ответственности',
        },
        paragraphs: {
          az: [
            'Mədəni qaydalar, qanunlar, SIM kart/nəqliyyat tövsiyələri, qiymətlər və AI bələdçinin cavabları ümumi məlumat xarakteri daşıyır. Qanunvericilik, viza, gömrük, vergi və təhlükəsizlik qaydaları dəyişə bilər — rəsmi qərarlardan əvvəl müvafiq dövlət və səfirlik mənbələrini yoxlayın.',
            'Təcili hallarda tətbiqdəki məlumatlara güvənməzdən əvvəl olduğunuz ölkənin rəsmi təcili yardım nömrələrinə müraciət edin.',
            'Valyuta məzənnələri, iş saatları, gediş haqları və bilet qiymətləri təxmini göstərilə bilər və üçüncü tərəf mənbələrindən asılıdır.',
          ],
          en: [
            'Cultural notes, local rules, SIM/transit tips, prices, and AI guide responses are provided for general informational purposes only. Laws, visa rules, customs, and safety conditions change — always verify critical requirements with official government or embassy sources.',
            'In any medical, legal, or safety emergency, contact official local emergency services immediately.',
            'Exchange rates, opening hours, transit fares, and ticket prices may be approximate and depend on third-party providers.',
          ],
          ru: [
            'Культурные заметки, местные правила, советы по связи и транспорту, цены и ответы AI-гида носят справочный характер. Законы, визовые и таможенные правила могут меняться — перед важными решениями сверяйтесь с официальными источниками.',
            'В экстренных ситуациях незамедлительно обращайтесь в официальные местные экстренные службы.',
            'Курсы валют, часы работы, стоимость проезда и билетов могут быть ориентировочными и зависеть от сторонних поставщиков.',
          ],
        },
      },
      {
        heading: {
          az: '3. İstifadəçi hesabı və təhlükəsizlik',
          en: '3. Accounts & Security',
          ru: '3. Аккаунты и безопасность',
        },
        paragraphs: {
          az: [
            'Hesab yaratmaqla təqdim etdiyiniz məlumatların düzgün olduğunu və giriş məlumatlarınızı (e-poçt, şifrə və ya OAuth sessiyası) məxfi saxlayacağınızı təsdiq edirsiniz.',
            'Tətbiqdən istifadə etmək üçün ən azı 16 yaşınız (və ya yaşadığınız ölkədə rəqəmsal razılıq üçün tələb olunan minimum yaş) tamam olmalıdır.',
            'Qonaq rejimində seçimləriniz yalnız cihazınızda saxlanılır və buludla sinxronizasiya olunmur.',
          ],
          en: [
            'By creating an account, you confirm that your details are accurate and agree to keep your credentials and login sessions confidential.',
            'You must be at least 16 years old (or the minimum digital consent age in your jurisdiction) to create an account.',
            'In guest mode, preferences stay on your device only and are not synced to the cloud.',
          ],
          ru: [
            'Создавая аккаунт, вы подтверждаете достоверность данных и обязуетесь хранить свои учётные данные и сессии в тайне.',
            'Для создания аккаунта вам должно быть не менее 16 лет (или минимального возраста цифрового согласия в вашей юрисдикции).',
            'В гостевом режиме настройки сохраняются только на вашем устройстве и не синхронизируются с облаком.',
          ],
        },
      },
      {
        heading: {
          az: '4. Üçüncü tərəf linkləri və xarici xidmətlər',
          en: '4. Third-Party Links & External Services',
          ru: '4. Сторонние ссылки и внешние сервисы',
        },
        paragraphs: {
          az: [
            'ZeroShock restoranların rəsmi saytlarına, bilet platformalarına (məsələn, aviaşirkət və ya konsert kassalarına) və xəritə xidmətlərinə keçidlər təqdim edə bilər.',
            'Bütün alış-veriş, rezervasiya və ödənişlər həmin kənar saytlarda həyata keçirilir. ZeroShock xarici platformaların məzmununa, ödəniş əməliyyatlarına və xidmət keyfiyyətinə görə məsuliyyət daşımır.',
          ],
          en: [
            'ZeroShock may link to restaurant websites, official ticketing platforms, airline search sites, and external map services.',
            'All bookings, ticket purchases, and payments occur directly on those external platforms. ZeroShock is not responsible for third-party content, transactions, or service availability.',
          ],
          ru: [
            'ZeroShock может содержать ссылки на сайты ресторанов, официальные билетные кассы, поисковики авиабилетов и картографические сервисы.',
            'Все бронирования, покупки и оплаты происходят непосредственно на внешних платформах. ZeroShock не несёт ответственности за их контент, транзакции и качество услуг.',
          ],
        },
      },
      {
        heading: {
          az: '5. Qəbuledilən istifadə və limitlər',
          en: '5. Acceptable Use & Fair Limits',
          ru: '5. Допустимое использование и лимиты',
        },
        paragraphs: {
          az: [
            'Tətbiqdən yalnız şəxsi və qanuni səyahət məqsədləri üçün istifadə etməyə razılaşırsınız. Avtomatlaşdırılmış sorğular göndərmək, server limitlərini (rate limit) aşmağa çalışmaq, təhlükəsizlik mexanizmlərini sındırmaq və ya sistemi sui-istifadə etmək qadağandır.',
            'Sistemin sabitliyini qorumaq üçün AI bələdçi, canlı axtarış və e-poçt oxuma funksiyalarına gündəlik və dəqiqəlik sorğu limitləri tətbiq edilir.',
          ],
          en: [
            'You agree to use ZeroShock solely for personal, lawful travel planning. Automated scraping, bypassing rate limits, probing security boundaries, or abusing API resources is prohibited.',
            'To maintain service stability, daily and per-minute usage caps apply to the AI guide, live search, and ticket parsing features.',
          ],
          ru: [
            'Вы обязуетесь использовать ZeroShock исключительно для личного и законного планирования поездок. Запрещены автоматический сбор данных, обход лимитов, вмешательство в защиту и злоупотребление API.',
            'Для стабильной работы сервиса к AI-гиду, живому поиску и разбору билетов применяются минутные и дневные лимиты.',
          ],
        },
      },
      {
        heading: {
          az: '6. Hesabın bağlanması və şərtlərdə dəyişiklik',
          en: '6. Termination & Changes to Terms',
          ru: '6. Удаление аккаунта и изменения условий',
        },
        paragraphs: {
          az: [
            'İstənilən vaxt “Profil → Hesabı sil” bölməsindən hesabınızı və bağlı məlumatlarınızı silərək istifadəyə son verə bilərsiniz.',
            'Bu şərtlər xidmət yeniləndikcə dəyişdirilə bilər; yenilənmiş mətn tətbiqdə dərc edildiyi andan qüvvəyə minir.',
          ],
          en: [
            'You may stop using the service at any time and permanently remove your account via Profile → Delete account.',
            'We may update these terms as the service evolves; updated terms take effect once published inside the app.',
          ],
          ru: [
            'Вы можете прекратить использование сервиса в любой момент и навсегда удалить аккаунт в разделе Профиль → Удалить аккаунт.',
            'Мы можем обновлять настоящие условия по мере развития сервиса; актуальная редакция вступает в силу с момента публикации в приложении.',
          ],
        },
      },
    ],
  },
  privacy: {
    intro: {
      az: 'Məxfiliyiniz bizim üçün önəmlidir. Bu Məxfilik siyasəti ZeroShock-un hansı məlumatları topladığını, necə qoruduğunu, hansı xidmətlərlə paylaşdığını və məlumatlarınız üzərindəki hüquqlarınızı izah edir.',
      en: 'Your privacy matters to us. This Privacy Policy explains what data ZeroShock collects, how it is protected, which processors help power the app, and how you control or delete your information.',
      ru: 'Ваша конфиденциальность важна для нас. В этой Политике конфиденциальности описано, какие данные собирает ZeroShock, как они защищаются, какие сервисы участвуют в обработке и как вы можете управлять своими данными.',
    },
    sections: [
      {
        heading: {
          az: '1. Topladığımız məlumatlar',
          en: '1. Data We Collect',
          ru: '1. Какие данные мы собираем',
        },
        paragraphs: {
          az: [
            'Hesab məlumatları: E-poçtla və ya Google / Apple vasitəsilə qeydiyyatdan keçdikdə e-poçt ünvanınız və ad-soyadınız (profil adı) autentifikasiya üçün saxlanılır.',
            'Səyahət profili və tətbiq seçimləri: Seçdiyiniz dil, görünüş rejimi (Sistem/Açıq/Tünd), ev və gedilən ölkə, səyahətçi tipi (turist/tələbə/expat), qidalanma seçimləri, səfər tarixləri, bildiriş ayarları və yadda saxlanan restoran/tədbir/marşrutlar.',
            'Yönləndirilmiş bilet e-poçtları (istəyə bağlı): Yalnız siz özəl yönləndirmə ünvanınıza bilet e-poçtu göndərdikdə, mətnin içindən uçuş nömrəsi, hava limanları, uçuş/eniş tarixi və saatı çıxarılır. E-poçtun tam mətni verilənlər bazasında saxlanılmır.',
            'Push bildiriş tokenləri (istəyə bağlı): Mobil tətbiqdə bildiriş icazəsi verdikdə səfər xatırlatmaları üçün cihazın Expo Push Token-i saxlanılır.',
            'Ziyarətlər və location (istəyə bağlı): “Ölkə rozetləri”ni aktiv etsəniz, tətbiq açıq olanda yeriniz cihazda yoxlanılır (mobil cihazda ölkəni müəyyən etmək üçün telefonun öz geocoder xidməti istifadə olunur). Koordinatlar saxlanılmır; yalnız getdiyiniz ölkə, məkan və tarix qeyd olunur. Qazanılan rozetlər və səyahət tarixçəsi profilinizdə görünə bilər.',
          ],
          en: [
            'Account data: When you sign up with email or Google / Apple, your email address and display name are stored for authentication.',
            'Travel profile & preferences: Your selected language, theme mode (System/Light/Dark), home and destination countries, traveler type (tourist/student/expat), dietary filters, trip dates, alert preferences, and saved restaurants, events, or routes.',
            'Forwarded ticket emails (optional): Only when you forward a ticket email to your private forwarding address, we extract flight numbers, airports, and scheduled departure/arrival times. Raw email bodies are not persisted in our database.',
            'Push tokens (optional): If you grant notification permission on mobile, an Expo Push Token is stored to deliver trip reminders.',
            'Visits & location (optional): If you turn on country badges, your position is checked on your device while the app is open (on mobile, the phone’s own geocoder is used to find the country). Coordinates are not stored; only the countries and places you visited and the date are recorded. Earned badges and travel history can appear on your profile.',
          ],
          ru: [
            'Данные аккаунта: При регистрации по почте или через Google / Apple ваш адрес эл. почты и имя профиля сохраняются для аутентификации.',
            'Профиль путешественника и настройки: Выбранный язык, тема оформления, родная и целевая страны, тип поездки (турист/студент/переезд), пищевые фильтры, даты поездки, настройки уведомлений и сохранённые места/маршруты.',
            'Пересланные письма с билетами (по желанию): Только при пересылке билета на ваш личный адрес извлекаются номер рейса, аэропорты и время вылета/прилёта. Исходный текст письма не сохраняется в базе.',
            'Push-токены (по желанию): При разрешении уведомлений на мобильном устройстве сохраняется Expo Push Token для напоминаний о рейсах.',
            'Визиты и геолокация (по желанию): Если включить значки стран, местоположение проверяется на устройстве, пока приложение открыто (на телефоне страна определяется встроенным геокодером). Координаты не сохраняются — только посещённые страны, места и дата. Полученные значки и история путешествий могут отображаться в профиле.',
          ],
        },
      },
      {
        heading: {
          az: '2. Məlumatlardan necə istifadə edirik',
          en: '2. How We Use Your Data',
          ru: '2. Как мы используем данные',
        },
        paragraphs: {
          az: [
            'Hesabınıza girişinizi təmin etmək, seçimlərinizi cihazlarınız arasında sinxronlaşdırmaq və AI bələdçinin cavablarını səyahət profilinizə uyğunlaşdırmaq üçün.',
            'Səfər tarixlərinizə düşən tədbirləri göstərmək, seçilmiş ölkələr üzrə mədəni müqayisələri və ikiqat valyuta qiymətlərini hesablamaq üçün.',
            'Sui-istifadənin qarşısını almaq üçün sorğu limitləri tətbiq edilir; bu mexanizmlərdə xam IP ünvanları saxlanılmır.',
          ],
          en: [
            'To authenticate your session, sync your travel preferences across devices, and tailor AI guide responses to your destination, traveler type, and dietary needs.',
            'To filter events matching your trip dates and display relevant cultural comparisons and dual-currency prices.',
            'To protect service availability via rate limiting without storing raw IP addresses.',
          ],
          ru: [
            'Для входа в аккаунт, синхронизации настроек между устройствами и адаптации ответов AI-гида под направление, тип поездки и питание.',
            'Для подбора событий под даты вашей поездки, культурных сравнений и расчёта цен в двух валютах.',
            'Для защиты сервиса от перегрузок с помощью лимитов без хранения сырых IP-адресов.',
          ],
        },
      },
      {
        heading: {
          az: '3. Üçüncü tərəf xidmət təminatçıları',
          en: '3. Third-Party Service Providers',
          ru: '3. Сторонние поставщики услуг',
        },
        paragraphs: {
          az: [
            'Supabase: Autentifikasiya, Row Level Security (RLS) ilə qorunan verilənlər bazası və server funksiyaları üçün istifadə olunur.',
            'Anthropic (Claude): AI bələdçiyə verilən sualların cavablandırılması və yönləndirilmiş bilet e-poçtlarından uçuş məlumatlarının çıxarılması üçün istifadə olunur.',
            'Google Places / Routes API, Ticketmaster, OpenStreetMap və Exchange Rate API: Canlı restoran, marşrut, tədbir, xəritə və valyuta məzənnəsi məlumatları üçün sorğular göndərilir. Google məkan/marşrut cavabları bazamızda saxlanılmır.',
            'Expo Push Service: Aktiv edildikdə mobil bildirişlərin çatdırılması üçün istifadə olunur.',
          ],
          en: [
            'Supabase: Used for authentication, database storage protected by Row Level Security (RLS), and Edge Functions.',
            'Anthropic (Claude): Processes AI guide questions and extracts structured flight details from forwarded ticket emails.',
            'Google Places / Routes API, Ticketmaster, OpenStreetMap, and Exchange Rate API: Provide live restaurant, transit, event, map tile, and currency rate data. Google Places/Routes responses are never stored in our database.',
            'Expo Push Service: Delivers mobile push notifications when enabled.',
          ],
          ru: [
            'Supabase: Используется для аутентификации, базы данных с защитой Row Level Security (RLS) и серверных функций.',
            'Anthropic (Claude): Обрабатывает вопросы к AI-гиду и извлекает данные о рейсах из пересланных писем с билетами.',
            'Google Places / Routes API, Ticketmaster, OpenStreetMap и Exchange Rate API: Предоставляют живые данные о ресторанах, транспорте, событиях, картах и курсах валют. Ответы Google не сохраняются в нашей базе.',
            'Expo Push Service: Доставляет мобильные push-уведомления при их включении.',
          ],
        },
      },
      {
        heading: {
          az: '4. Məlumatların saxlanması və təhlükəsizlik',
          en: '4. Data Storage & Security',
          ru: '4. Хранение и защита данных',
        },
        paragraphs: {
          az: [
            'Bütün əlaqələr şifrələnmiş HTTPS/TLS üzərindən aparılır. Autentifikasiya PKCE axını ilə qorunur və verilənlər bazasında RLS qaydaları hər istifadəçiyə yalnız öz məlumatlarına çıxış imkanı verir.',
            'Qonaq rejimində və ya oflayn işlədikdə məlumatlar cihazın lokal yaddaşında (`AsyncStorage`) saxlanılır.',
          ],
          en: [
            'All traffic is transmitted over encrypted HTTPS/TLS. Authentication uses the PKCE flow, and database Row Level Security ensures users can access only their own records.',
            'In guest mode or offline, preferences are stored locally on your device (`AsyncStorage`).',
          ],
          ru: [
            'Весь трафик передаётся по шифрованному протоколу HTTPS/TLS. Аутентификация использует PKCE, а политики RLS в базе данных ограничивают доступ каждого пользователя только его собственными записями.',
            'В гостевом режиме и офлайн настройки хранятся локально на устройстве (`AsyncStorage`).',
          ],
        },
      },
      {
        heading: {
          az: '5. Sizin hüquqlarınız və hesabın silinməsi',
          en: '5. Your Rights & Account Deletion',
          ru: '5. Ваши права и удаление данных',
        },
        paragraphs: {
          az: [
            'Profil ayarlarınızı istənilən vaxt yeniləyə, e-poçt bilet sinxronizasiyasını söndürə və ya bildirişləri deaktiv edə bilərsiniz.',
            '“Profil → Hesabı sil” düyməsi ilə hesabınızı, profilinizi, uçuş məlumatlarınızı, push tokenlərinizi və yönləndirmə ünvanınızı dərhal və həmişəlik silə bilərsiniz.',
          ],
          en: [
            'You can update your profile preferences, disable ticket email sync, or turn off notifications at any time.',
            'Using Profile → Delete account permanently deletes your account, profile, detected flights, push tokens, and forwarding address.',
          ],
          ru: [
            'Вы можете в любой момент изменить настройки профиля, отключить синхронизацию билетов или уведомления.',
            'С помощью кнопки Профиль → Удалить аккаунт можно навсегда удалить ваш аккаунт, профиль, рейсы, push-токены и адрес пересылки.',
          ],
        },
      },
      {
        heading: {
          az: '6. Siyasətdə dəyişikliklər',
          en: '6. Policy Updates',
          ru: '6. Обновления политики',
        },
        paragraphs: {
          az: [
            'Xidmətimiz inkişaf etdikcə bu Məxfilik siyasəti yenilənə bilər. Əhəmiyyətli dəyişikliklər tətbiq daxilində yenilənmiş tarixlə əks etdiriləcək.',
          ],
          en: [
            'We may update this Privacy Policy as ZeroShock evolves. Material updates will be reflected in the app with a revised effective date.',
          ],
          ru: [
            'По мере развития ZeroShock эта Политика конфиденциальности может обновляться. Значимые изменения отражаются в приложении с обновлением даты редакции.',
          ],
        },
      },
    ],
  },
};
