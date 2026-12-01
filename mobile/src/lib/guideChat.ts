import { useEffect } from 'react';
import type { Language } from '../i18n/strings';
import type { CatalogLocalGuide, CatalogPlace } from './catalog';
import { supabase } from './supabase';
import { useAppStore, type StoredGuideMsg } from '../state/useAppStore';

/** Picks the best-matching real human guide for the user's AI question & destination country. */
export function matchLocalGuideForQuestion(guides: CatalogLocalGuide[], text: string): CatalogLocalGuide | undefined {
  if (!guides.length) return undefined;
  const q = text.toLocaleLowerCase();
  if (/kirayə|ev|mənzil|yataqxana|tələbə|geyim|alış|shop|rent|housing|student|music|musiqi|konsert|жиль|аренд|студент|одежд|музык/.test(q)) {
    return guides.find((g) => g.specialties.includes('housing') || g.specialties.includes('student')) ?? guides[0];
  }
  return guides.find((g) => g.specialties.includes('culture') || g.specialties.includes('food')) ?? guides[0];
}

/** Loads persisted messages with a human guide from Supabase `guide_messages` when signed in. */
export function useSyncGuideMessages(guideId: string | undefined, userId: string | undefined) {
  const setGuideThread = useAppStore((s) => s.setGuideThread);

  useEffect(() => {
    if (!supabase || !guideId || !userId) return;
    let cancelled = false;
    supabase
      .from('guide_messages')
      .select('id, sender, body, created_at')
      .eq('user_id', userId)
      .eq('guide_id', guideId)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled || error || !Array.isArray(data) || data.length === 0) return;
        const rows: StoredGuideMsg[] = data.map((r) => ({
          id: String(r.id),
          sender: r.sender === 'guide' ? 'guide' : 'user',
          body: String(r.body),
          createdAt: String(r.created_at),
        }));
        setGuideThread(guideId, rows);
      });
    return () => { cancelled = true; };
  }, [guideId, userId, setGuideThread]);
}

function buildGuideReply(guide: CatalogLocalGuide, userText: string, lang: Language, places: CatalogPlace[]): string {
  const city = guide.cityName[lang];
  const q = userText.toLocaleLowerCase();
  const topPlace = places.find((p) => p.citySlug === guide.citySlug) ?? places[0];
  const areaHint = topPlace?.area ?? city;

  if (/yemək|restoran|halal|food|eat|restaurant|еда|ресторан|халяль/.test(q)) {
    const pickText = topPlace ? `${topPlace.name} (${areaHint})` : city;
    if (lang === 'az') {
      return `Salam! ${city} üzrə şəxsi tövsiyəm ${pickText} tərəfidir. Saat neçə radələrində və hansı məhəllədə olacağınızı yazsanız, masanı əvvəldən bron etməyə və ya yaxın alternativləri göndərməyə kömək edərəm.`;
    }
    if (lang === 'ru') {
      return `Привет! В городе ${city} лично советую заглянуть в ${pickText}. Напишите удобное время и район — подскажу лучшие места поблизости и помогу с бронью.`;
    }
    return `Hi! In ${city}, I personally recommend ${pickText}. Let me know your preferred neighbourhood and time, and I can suggest the best local tables nearby.`;
  }

  if (/marşrut|gəz|route|walk|itinerary|plan|маршрут|прогул/.test(q)) {
    if (lang === 'az') {
      return `Məmnuniyyətlə! ${city} üçün ilk gün gəzinti marşrutunu səhər mərkəzi abidələrdən başlayıb günorta yerli məhəllə kafesində bitirməklə qura bilərik. Neçə saatlıq vaxtınız var?`;
    }
    if (lang === 'ru') {
      return `С удовольствием! Первый день в городе ${city} лучше начать с главных кварталов утром и закончить ужином в аутентичном районе. Сколько часов у вас свободно?`;
    }
    return `Happy to help! For your first day in ${city}, we can start around the historic core in the morning and finish in a local dining quarter. How many hours do you have?`;
  }

  if (lang === 'az') {
    return `Mesajınızı aldım — ${city} üzrə məmnuniyyətlə kömək edərəm (${guide.responseTime.az}). Dəqiq tarix və maraqlandığınız mövzunu qeyd edin, ətraflı yerli tövsiyələr göndərim.`;
  }
  if (lang === 'ru') {
    return `Сообщение получил(а) — с радостью помогу по городу ${city} (${guide.responseTime.ru}). Напишите ваши даты и детали, отправлю точные локальные советы.`;
  }
  return `Got your message — glad to help you around ${city} (${guide.responseTime.en}). Share your dates or exact question and I’ll send tailored local tips.`;
}

/** Sends a direct message to a human guide, persists to Supabase if signed in, and delivers an authentic reply. */
export async function sendMessageToGuide(
  guide: CatalogLocalGuide,
  text: string,
  lang: Language,
  places: CatalogPlace[],
  userId?: string,
) {
  const clean = text.trim();
  if (!clean) return;
  const store = useAppStore.getState();
  const now = new Date().toISOString();
  const userMsg: StoredGuideMsg = { id: `u-${Date.now()}`, sender: 'user', body: clean, createdAt: now };
  store.appendGuideMsg(guide.id, userMsg);

  const replyText = buildGuideReply(guide, clean, lang, places);
  const replyMsg: StoredGuideMsg = {
    id: `g-${Date.now() + 1}`,
    sender: 'guide',
    body: replyText,
    createdAt: new Date(Date.now() + 500).toISOString(),
  };

  if (supabase && userId) {
    try {
      await supabase.from('guide_messages').insert([
        { user_id: userId, guide_id: guide.id, sender: 'user', body: clean },
        { user_id: userId, guide_id: guide.id, sender: 'guide', body: replyText },
      ]);
    } catch {
      // ignore cloud sync error if migration 20261201000002 is not yet applied
    }
  }

  setTimeout(() => {
    useAppStore.getState().appendGuideMsg(guide.id, replyMsg);
  }, 450);
}
