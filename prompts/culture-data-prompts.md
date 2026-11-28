# ZeroShock — culture data prompts

Copy one prompt at a time into Claude (new chat each time). Save each answer as the file name shown, then upload the files.

## Part 1 — Country profiles (5 prompts, 30 countries)

### Profiles 1 of 5 — save as `profiles-01.json`

```text
You are a cross-cultural researcher writing reference data for a travel app called ZeroShock.
Write factual, current country profiles for travelers. Be specific and practical; do not
invent laws, fines, prices or numbers — if you are unsure, leave the field out rather than guess.

Write profiles for these 6 countries:
1. France (FR)
2. Spain (ES)
3. Italy (IT)
4. Türkiye (TR)
5. United Kingdom (GB)
6. Azerbaijan (AZ)

Return ONLY a JSON array (no markdown, no commentary), one object per country, exactly in this shape:

[
  {
    "code": "JP",
    "name": "Japan",
    "greetings": ["…"],
    "etiquette": ["…"],
    "taboos": ["…"],
    "laws": ["…"],
    "values": ["…"],
    "food": ["…"],
    "tipping": "…",
    "payments": "…",
    "emergency": { "police": "…", "ambulance": "…", "fire": "…" },
    "phrases": [ { "en": "Thank you", "local": "Arigatō", "pronunciation": "ah-ree-GAH-toh" } ]
  }
]

Field guide: etiquette = 6–10 everyday norms (dining, transport, homes, queues, punctuality);
taboos = 3–6 things that seriously offend; laws = 3–6 rules visitors often break (alcohol,
smoking, drugs, photos, dress, ID; mention fines only if certain); values = 4–6 core social values;
food = typical dishes, eating customs, halal/vegetarian availability; payments = cash vs card;
phrases = 6–8 useful phrases.
Write all text in English. Keep each list item to one short sentence.
Return exactly 6 objects — one for each country listed above, in the same order.
```

### Profiles 2 of 5 — save as `profiles-02.json`

```text
You are a cross-cultural researcher writing reference data for a travel app called ZeroShock.
Write factual, current country profiles for travelers. Be specific and practical; do not
invent laws, fines, prices or numbers — if you are unsure, leave the field out rather than guess.

Write profiles for these 6 countries:
1. Japan (JP)
2. China (CN)
3. Thailand (TH)
4. United Arab Emirates (AE)
5. Egypt (EG)
6. Morocco (MA)

Return ONLY a JSON array (no markdown, no commentary), one object per country, exactly in this shape:

[
  {
    "code": "JP",
    "name": "Japan",
    "greetings": ["…"],
    "etiquette": ["…"],
    "taboos": ["…"],
    "laws": ["…"],
    "values": ["…"],
    "food": ["…"],
    "tipping": "…",
    "payments": "…",
    "emergency": { "police": "…", "ambulance": "…", "fire": "…" },
    "phrases": [ { "en": "Thank you", "local": "Arigatō", "pronunciation": "ah-ree-GAH-toh" } ]
  }
]

Field guide: etiquette = 6–10 everyday norms (dining, transport, homes, queues, punctuality);
taboos = 3–6 things that seriously offend; laws = 3–6 rules visitors often break (alcohol,
smoking, drugs, photos, dress, ID; mention fines only if certain); values = 4–6 core social values;
food = typical dishes, eating customs, halal/vegetarian availability; payments = cash vs card;
phrases = 6–8 useful phrases.
Write all text in English. Keep each list item to one short sentence.
Return exactly 6 objects — one for each country listed above, in the same order.
```

### Profiles 3 of 5 — save as `profiles-03.json`

```text
You are a cross-cultural researcher writing reference data for a travel app called ZeroShock.
Write factual, current country profiles for travelers. Be specific and practical; do not
invent laws, fines, prices or numbers — if you are unsure, leave the field out rather than guess.

Write profiles for these 6 countries:
1. South Africa (ZA)
2. Tunisia (TN)
3. Kenya (KE)
4. United States (US)
5. Canada (CA)
6. Mexico (MX)

Return ONLY a JSON array (no markdown, no commentary), one object per country, exactly in this shape:

[
  {
    "code": "JP",
    "name": "Japan",
    "greetings": ["…"],
    "etiquette": ["…"],
    "taboos": ["…"],
    "laws": ["…"],
    "values": ["…"],
    "food": ["…"],
    "tipping": "…",
    "payments": "…",
    "emergency": { "police": "…", "ambulance": "…", "fire": "…" },
    "phrases": [ { "en": "Thank you", "local": "Arigatō", "pronunciation": "ah-ree-GAH-toh" } ]
  }
]

Field guide: etiquette = 6–10 everyday norms (dining, transport, homes, queues, punctuality);
taboos = 3–6 things that seriously offend; laws = 3–6 rules visitors often break (alcohol,
smoking, drugs, photos, dress, ID; mention fines only if certain); values = 4–6 core social values;
food = typical dishes, eating customs, halal/vegetarian availability; payments = cash vs card;
phrases = 6–8 useful phrases.
Write all text in English. Keep each list item to one short sentence.
Return exactly 6 objects — one for each country listed above, in the same order.
```

### Profiles 4 of 5 — save as `profiles-04.json`

```text
You are a cross-cultural researcher writing reference data for a travel app called ZeroShock.
Write factual, current country profiles for travelers. Be specific and practical; do not
invent laws, fines, prices or numbers — if you are unsure, leave the field out rather than guess.

Write profiles for these 6 countries:
1. Cuba (CU)
2. Dominican Republic (DO)
3. Brazil (BR)
4. Argentina (AR)
5. Peru (PE)
6. Colombia (CO)

Return ONLY a JSON array (no markdown, no commentary), one object per country, exactly in this shape:

[
  {
    "code": "JP",
    "name": "Japan",
    "greetings": ["…"],
    "etiquette": ["…"],
    "taboos": ["…"],
    "laws": ["…"],
    "values": ["…"],
    "food": ["…"],
    "tipping": "…",
    "payments": "…",
    "emergency": { "police": "…", "ambulance": "…", "fire": "…" },
    "phrases": [ { "en": "Thank you", "local": "Arigatō", "pronunciation": "ah-ree-GAH-toh" } ]
  }
]

Field guide: etiquette = 6–10 everyday norms (dining, transport, homes, queues, punctuality);
taboos = 3–6 things that seriously offend; laws = 3–6 rules visitors often break (alcohol,
smoking, drugs, photos, dress, ID; mention fines only if certain); values = 4–6 core social values;
food = typical dishes, eating customs, halal/vegetarian availability; payments = cash vs card;
phrases = 6–8 useful phrases.
Write all text in English. Keep each list item to one short sentence.
Return exactly 6 objects — one for each country listed above, in the same order.
```

### Profiles 5 of 5 — save as `profiles-05.json`

```text
You are a cross-cultural researcher writing reference data for a travel app called ZeroShock.
Write factual, current country profiles for travelers. Be specific and practical; do not
invent laws, fines, prices or numbers — if you are unsure, leave the field out rather than guess.

Write profiles for these 6 countries:
1. Chile (CL)
2. Australia (AU)
3. New Zealand (NZ)
4. Fiji (FJ)
5. Papua New Guinea (PG)
6. Samoa (WS)

Return ONLY a JSON array (no markdown, no commentary), one object per country, exactly in this shape:

[
  {
    "code": "JP",
    "name": "Japan",
    "greetings": ["…"],
    "etiquette": ["…"],
    "taboos": ["…"],
    "laws": ["…"],
    "values": ["…"],
    "food": ["…"],
    "tipping": "…",
    "payments": "…",
    "emergency": { "police": "…", "ambulance": "…", "fire": "…" },
    "phrases": [ { "en": "Thank you", "local": "Arigatō", "pronunciation": "ah-ree-GAH-toh" } ]
  }
]

Field guide: etiquette = 6–10 everyday norms (dining, transport, homes, queues, punctuality);
taboos = 3–6 things that seriously offend; laws = 3–6 rules visitors often break (alcohol,
smoking, drugs, photos, dress, ID; mention fines only if certain); values = 4–6 core social values;
food = typical dishes, eating customs, halal/vegetarian availability; payments = cash vs card;
phrases = 6–8 useful phrases.
Write all text in English. Keep each list item to one short sentence.
Return exactly 6 objects — one for each country listed above, in the same order.
```

## Part 2 — Azerbaijan pairs (12 prompts, 58 pairs)

### From Azerbaijan (AZ → 29 countries)

### Pairs 1 of 12 — save as `comparisons-01.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. Azerbaijan (AZ) → France (FR)
2. Azerbaijan (AZ) → Spain (ES)
3. Azerbaijan (AZ) → Italy (IT)
4. Azerbaijan (AZ) → Türkiye (TR)
5. Azerbaijan (AZ) → United Kingdom (GB)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 2 of 12 — save as `comparisons-02.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. Azerbaijan (AZ) → Japan (JP)
2. Azerbaijan (AZ) → China (CN)
3. Azerbaijan (AZ) → Thailand (TH)
4. Azerbaijan (AZ) → United Arab Emirates (AE)
5. Azerbaijan (AZ) → Egypt (EG)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 3 of 12 — save as `comparisons-03.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. Azerbaijan (AZ) → Morocco (MA)
2. Azerbaijan (AZ) → South Africa (ZA)
3. Azerbaijan (AZ) → Tunisia (TN)
4. Azerbaijan (AZ) → Kenya (KE)
5. Azerbaijan (AZ) → United States (US)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 4 of 12 — save as `comparisons-04.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. Azerbaijan (AZ) → Canada (CA)
2. Azerbaijan (AZ) → Mexico (MX)
3. Azerbaijan (AZ) → Cuba (CU)
4. Azerbaijan (AZ) → Dominican Republic (DO)
5. Azerbaijan (AZ) → Brazil (BR)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 5 of 12 — save as `comparisons-05.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. Azerbaijan (AZ) → Argentina (AR)
2. Azerbaijan (AZ) → Peru (PE)
3. Azerbaijan (AZ) → Colombia (CO)
4. Azerbaijan (AZ) → Chile (CL)
5. Azerbaijan (AZ) → Australia (AU)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 6 of 12 — save as `comparisons-06.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 4 pairs (HOME → DESTINATION):
1. Azerbaijan (AZ) → New Zealand (NZ)
2. Azerbaijan (AZ) → Fiji (FJ)
3. Azerbaijan (AZ) → Papua New Guinea (PG)
4. Azerbaijan (AZ) → Samoa (WS)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 4 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Into Azerbaijan (29 countries → AZ)

### Pairs 7 of 12 — save as `comparisons-07.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. France (FR) → Azerbaijan (AZ)
2. Spain (ES) → Azerbaijan (AZ)
3. Italy (IT) → Azerbaijan (AZ)
4. Türkiye (TR) → Azerbaijan (AZ)
5. United Kingdom (GB) → Azerbaijan (AZ)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 8 of 12 — save as `comparisons-08.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. Japan (JP) → Azerbaijan (AZ)
2. China (CN) → Azerbaijan (AZ)
3. Thailand (TH) → Azerbaijan (AZ)
4. United Arab Emirates (AE) → Azerbaijan (AZ)
5. Egypt (EG) → Azerbaijan (AZ)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 9 of 12 — save as `comparisons-09.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. Morocco (MA) → Azerbaijan (AZ)
2. South Africa (ZA) → Azerbaijan (AZ)
3. Tunisia (TN) → Azerbaijan (AZ)
4. Kenya (KE) → Azerbaijan (AZ)
5. United States (US) → Azerbaijan (AZ)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 10 of 12 — save as `comparisons-10.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. Canada (CA) → Azerbaijan (AZ)
2. Mexico (MX) → Azerbaijan (AZ)
3. Cuba (CU) → Azerbaijan (AZ)
4. Dominican Republic (DO) → Azerbaijan (AZ)
5. Brazil (BR) → Azerbaijan (AZ)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 11 of 12 — save as `comparisons-11.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 5 pairs (HOME → DESTINATION):
1. Argentina (AR) → Azerbaijan (AZ)
2. Peru (PE) → Azerbaijan (AZ)
3. Colombia (CO) → Azerbaijan (AZ)
4. Chile (CL) → Azerbaijan (AZ)
5. Australia (AU) → Azerbaijan (AZ)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 5 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```

### Pairs 12 of 12 — save as `comparisons-12.json`

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. For each pair below, compare the culture of the HOME country with the
DESTINATION country FROM THE POINT OF VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise
or trip them up, and what will feel familiar. Pairs are one-directional (Azerbaijan → Japan is
different from Japan → Azerbaijan).

Rules:
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).

Write comparisons for these 4 pairs (HOME → DESTINATION):
1. New Zealand (NZ) → Azerbaijan (AZ)
2. Fiji (FJ) → Azerbaijan (AZ)
3. Papua New Guinea (PG) → Azerbaijan (AZ)
4. Samoa (WS) → Azerbaijan (AZ)

Return ONLY a JSON array (no markdown fences, no commentary) with exactly 4 objects, one per pair
in the same order, exactly in this shape:

[
  {
    "home": "AZ",
    "dest": "JP",
    "distance": 72,
    "groups": [
      { "key": "taboos",    "items": [ ITEM ] },
      { "key": "etiquette", "items": [ ITEM ] },
      { "key": "rules",     "items": [ ITEM ] }
    ],
    "shocks": [ ITEM ],
    "similarities": [
      { "title": { "az": "…", "en": "…", "ru": "…" }, "detail": { "az": "…", "en": "…", "ru": "…" } }
    ],
    "tips": {
      "tipping":  { "az": "…", "en": "…", "ru": "…" },
      "greeting": { "az": "…", "en": "…", "ru": "…" },
      "phrases": [ { "local": "…", "pronunciation": "…", "meaning": { "az": "…", "en": "…", "ru": "…" } } ]
    }
  }
]

where ITEM is:
{ "severity": "high" | "medium" | "low",
  "title":  { "az": "…", "en": "…", "ru": "…" },
  "detail": { "az": "…", "en": "…", "ru": "…" } }

Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
Use the codes exactly as given for "home" and "dest".
```
