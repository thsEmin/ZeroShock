# Showcase brochures: Gemini image prompts

Two copy-paste prompts for static showcase brochures that sit next to the live **View as Brochure** tri-fold
in the app. Every fact below comes from ZeroShock's bundled data, through the same builder the app uses
(`mobile/src/lib/brochure.ts`). Germany is not one of the 30 supported countries, so the second showcase
is **Azerbaijan → France**.

**Using the result in the app (optional):** save the image as `mobile/assets/brochures/AZ_JP.png` (or `AZ_FR.png`),
then register it in `staticBrochures` in `mobile/src/lib/brochure.ts`:

```ts
export const staticBrochures: Record<string, PhotoSource> = {
  AZ_JP: require('../../assets/brochures/AZ_JP.png'),
};
```

The viewer then shows a **Poster** toggle for that pair. The live tri-fold stays the default.

> Check the generated text before you show it. Image models often misspell small text, so keep the
> live tri-fold as the source of truth in the demo.

---

## 1. Azerbaijan → Japan (Tokyo)

```text
Design a print-ready TRI-FOLD TRAVEL BROCHURE, shown as one flat A4 landscape spread (297×210 mm,
3 equal vertical panels with subtle fold lines between them). Editorial travel-magazine style: warm
cream paper (#F7F2E8), near-black ink (#1E1B16), terracotta accent (#B4472C), deep teal accent
(#1F4F59), thin muted-gold rules (#B38A35). Serif display headings (Georgia-like), clean geometric
sans-serif body text (Montserrat-like). Generous margins, strong typographic hierarchy, no gradients,
no glow, no purple, no 3D, no stock-photo collage. All text must be crisp, correctly spelled and legible.

PANEL 1 (left, cover and quick guide):
- Small wordmark top-left: "ZeroShock". Top-right small caps: "TRI-FOLD TRAVEL GUIDE".
- Large photo: Sensō-ji temple in Asakusa, Tokyo, at dusk, with the lanterns lit. Small cream pill
  badge on the photo, bottom-left: "AZ → JP".
- Terracotta small caps: "AZERBAIJAN → JAPAN".
- Huge serif title: "Japan". Italic serif tagline: "Tokyo, without the culture shock".
- Thin meter labelled "CULTURE GAP": 74/100 filled in terracotta, with "Very different" on the right.
- 2×2 quick facts grid:
  CURRENCY: JPY (1 AZN ≈ 93.8 JPY) | EMERGENCY: 110
  AIRPORT: Tokyo · NRT | GETTING AROUND: Metro (ride ≈ 207 JPY)
- Tiny footer: "Made with ZeroShock".

PANEL 2 (middle, culture shock and etiquette):
- Terracotta small caps: "02 · CULTURE & ETIQUETTE". Serif heading: "What will surprise you".
- Three numbered items with large terracotta serif numerals:
  01 "Tipping is not part of the culture": staff may even chase you down to return extra cash.
  02 "Cash is still needed in many places": small ramen shops, shrines and rural buses often take cash only.
  03 "Slurping noodles is completely normal": it shows you enjoy the meal.
- DO (teal check icon): Bow slightly when greeting or thanking · Place cash or cards on the tray ·
  Carry your own trash until you find a bin.
- DON'T (terracotta cross icon): Stick chopsticks upright in rice · Talk on the phone on trains ·
  Wear outdoor shoes inside traditional spaces.
- Pale teal "SAY IT" box: こんにちは (Konnichiwa), "Hello" · ありがとうございます (Arigatō gozaimasu), "Thank you very much".

PANEL 3 (right, food and local spots):
- Teal small caps: "03 · FOOD & LOCAL SPOTS". Serif heading: "Where to eat".
- "LOCAL PICKS" list, each with a serif name, small grey details and a teal price on the right:
  Ramen Honolu, Ramen · Shibuya, ≈1,100–1,900 JPY (small gold "Halal" tag)
  Sushi Dai, Sushi · Toyosu Market, ≈1,600–9,600 JPY
  Shin Hinomoto (Andy's), Izakaya · Yurakucho, ≈3,200–5,600 JPY
- "TASTES OF HOME": Bosphorus Hasan, Turkish · Shinjuku (Halal) · Ankara, Turkish · Shibuya.
- Gold left-ruled tip box: "Tipping: do not tip in Japan; excellent service is standard and included."
  "Greeting: a light bow and 'Konnichiwa' are preferred over handshakes or hugs."
- Tiny footer: "Prices are approximate · Azerbaijan → Japan".

Output: one high-resolution landscape image (3:2 or A4 ratio), flat-lay and straight-on, with no
perspective mock-up, hands or table.
```

---

## 2. Azerbaijan → France (Paris)

```text
Design a print-ready TRI-FOLD TRAVEL BROCHURE, shown as one flat A4 landscape spread (297×210 mm,
3 equal vertical panels with subtle fold lines between them). Editorial travel-magazine style: warm
cream paper (#F7F2E8), near-black ink (#1E1B16), terracotta accent (#B4472C), deep teal accent
(#1F4F59), thin muted-gold rules (#B38A35). Serif display headings (Georgia-like), clean geometric
sans-serif body text (Montserrat-like). Generous margins, strong typographic hierarchy, no gradients,
no glow, no purple, no 3D. All text must be crisp, correctly spelled and legible.

PANEL 1 (left, cover and quick guide):
- Small wordmark top-left: "ZeroShock". Top-right small caps: "TRI-FOLD TRAVEL GUIDE".
- Large photo: the Eiffel Tower seen from a Paris street in soft morning light. Small cream pill
  badge on the photo, bottom-left: "AZ → FR".
- Terracotta small caps: "AZERBAIJAN → FRANCE".
- Huge serif title: "France". Italic serif tagline: "Paris, without the culture shock".
- Thin meter labelled "CULTURE GAP": 48/100 filled in terracotta, with "Different" on the right.
- 2×2 quick facts grid:
  CURRENCY: EUR (1 AZN ≈ 0.54 EUR) | EMERGENCY: 112
  AIRPORT: Paris · CDG | GETTING AROUND: Metro (ride ≈ 2.10 EUR)
- Tiny footer: "Made with ZeroShock".

PANEL 2 (middle, culture shock and etiquette):
- Terracotta small caps: "02 · CULTURE & ETIQUETTE". Serif heading: "What will surprise you".
- Three numbered items with large terracotta serif numerals:
  01 "Shops close on Sundays and at lunch": unlike Baku, many stores close on Sundays.
  02 "Strict restaurant kitchen hours": a hot sit-down meal at 15:00 can be hard to find.
  03 "Tiny espresso instead of tea": order a "café allongé" for a longer coffee.
- DO (teal check icon): Greet and say goodbye in small shops · Keep your voice low in public ·
  Use the formal "vous" with strangers.
- DON'T (terracotta cross icon): Start in English without "Bonjour" · Touch produce at open-air
  markets · Call the waiter "Garçon!".
- Pale teal "SAY IT" box: Bonjour (bon-ZHOOR), "Hello" · Merci (mer-SEE), "Thank you".

PANEL 3 (right, food and local spots):
- Teal small caps: "03 · FOOD & LOCAL SPOTS". Serif heading: "Where to eat".
- "LOCAL PICKS" list, each with a serif name, small grey details and a teal price on the right:
  Le Relais de l'Entrecôte, Bistro steak-frites · Saint-Germain-des-Prés, ≈18–32 EUR
  Du Pain et des Idées, Boulangerie · Canal Saint-Martin, ≈3–8 EUR
  Breizh Café, Crêpes & galettes · Le Marais, ≈5–13 EUR
- "TASTES OF HOME": Shirvan, Azerbaijani & Iranian · Place de l'Alma · Colchide, Georgian · Montmartre.
- Gold left-ruled tip box: "Tipping: service is included; rounding up or 5–10% for great service is appreciated."
  "Greeting: always start with 'Bonjour' (or 'Bonsoir' in the evening)."
- Tiny footer: "Prices are approximate · Azerbaijan → France".

Output: one high-resolution landscape image (3:2 or A4 ratio), flat-lay and straight-on, with no
perspective mock-up, hands or table.
```
