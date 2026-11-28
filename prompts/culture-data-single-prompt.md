# ZeroShock — one prompt for all culture comparisons

**How to use**
1. Open a new Claude chat and paste the whole prompt below.
2. Claude answers Batch 1 (5 pairs). Copy the JSON part into `comparisons-01.json`.
3. Type **continue**. Claude answers Batch 2 → save as `comparisons-02.json`. Repeat until Batch 12 of 12.
4. If an answer is cut off or a file looks broken, type: **redo batch N**.
5. Upload all 12 files.

```text
You are a cross-cultural expert writing content for ZeroShock, a travel app that prepares
people for culture shock. You will produce cultural comparisons for ALL 58 country pairs listed
below, working through them in batches.

For each pair, compare the culture of the HOME country with the DESTINATION country FROM THE POINT OF
VIEW OF A PERSON FROM THE HOME COUNTRY: what will surprise or trip them up, and what will feel familiar.
Pairs are one-directional (Azerbaijan → Japan is different from Japan → Azerbaijan).

HOW TO WORK
- Each reply covers exactly ONE batch (5 pairs; the last batch has 4), in the order listed.
- Start now with Batch 1. After each reply, wait. When I write "continue", do the next batch.
- Begin every reply with one line: BATCH <number> of 12
  then the JSON array for that batch, and nothing else.
- Never skip, merge or repeat pairs. If a reply would be cut off, finish the current pair's object and
  close the array; I will ask you to continue.

CONTENT RULES
- Be accurate and practical. Do not invent laws, fines or numbers. No stereotypes or judgments about people.
- Severity: "high" = could cause serious offence, a fine or trouble with police; "medium" = noticeable
  social mistake; "low" = small difference that is good to know.
- Write every text field in three languages: Azerbaijani (az), English (en), Russian (ru).
  Use natural, correct Azerbaijani (Latin script with ə, ğ, ı, ö, ü, ç, ş). Titles max 8 words,
  details max 2 short sentences.
- distance: 0–100, how different the two cultures feel for this traveler (0 = almost the same).
- Counts per pair: taboos 2–4 items, etiquette 4–6, rules 2–4 (laws, fines, dress codes, alcohol,
  photos), shocks 3–5 (the biggest culture shocks for this traveler), similarities 4–6, phrases 5–8.
- Use the country codes exactly as given for "home" and "dest".

OUTPUT FORMAT (per batch: a JSON array, no markdown fences, no commentary)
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

ALL 58 PAIRS (HOME → DESTINATION), grouped into 12 batches:

Batch 1:
1. Azerbaijan (AZ) → France (FR)
2. Azerbaijan (AZ) → Spain (ES)
3. Azerbaijan (AZ) → Italy (IT)
4. Azerbaijan (AZ) → Türkiye (TR)
5. Azerbaijan (AZ) → United Kingdom (GB)

Batch 2:
6. Azerbaijan (AZ) → Japan (JP)
7. Azerbaijan (AZ) → China (CN)
8. Azerbaijan (AZ) → Thailand (TH)
9. Azerbaijan (AZ) → United Arab Emirates (AE)
10. Azerbaijan (AZ) → Egypt (EG)

Batch 3:
11. Azerbaijan (AZ) → Morocco (MA)
12. Azerbaijan (AZ) → South Africa (ZA)
13. Azerbaijan (AZ) → Tunisia (TN)
14. Azerbaijan (AZ) → Kenya (KE)
15. Azerbaijan (AZ) → United States (US)

Batch 4:
16. Azerbaijan (AZ) → Canada (CA)
17. Azerbaijan (AZ) → Mexico (MX)
18. Azerbaijan (AZ) → Cuba (CU)
19. Azerbaijan (AZ) → Dominican Republic (DO)
20. Azerbaijan (AZ) → Brazil (BR)

Batch 5:
21. Azerbaijan (AZ) → Argentina (AR)
22. Azerbaijan (AZ) → Peru (PE)
23. Azerbaijan (AZ) → Colombia (CO)
24. Azerbaijan (AZ) → Chile (CL)
25. Azerbaijan (AZ) → Australia (AU)

Batch 6:
26. Azerbaijan (AZ) → New Zealand (NZ)
27. Azerbaijan (AZ) → Fiji (FJ)
28. Azerbaijan (AZ) → Papua New Guinea (PG)
29. Azerbaijan (AZ) → Samoa (WS)
30. France (FR) → Azerbaijan (AZ)

Batch 7:
31. Spain (ES) → Azerbaijan (AZ)
32. Italy (IT) → Azerbaijan (AZ)
33. Türkiye (TR) → Azerbaijan (AZ)
34. United Kingdom (GB) → Azerbaijan (AZ)
35. Japan (JP) → Azerbaijan (AZ)

Batch 8:
36. China (CN) → Azerbaijan (AZ)
37. Thailand (TH) → Azerbaijan (AZ)
38. United Arab Emirates (AE) → Azerbaijan (AZ)
39. Egypt (EG) → Azerbaijan (AZ)
40. Morocco (MA) → Azerbaijan (AZ)

Batch 9:
41. South Africa (ZA) → Azerbaijan (AZ)
42. Tunisia (TN) → Azerbaijan (AZ)
43. Kenya (KE) → Azerbaijan (AZ)
44. United States (US) → Azerbaijan (AZ)
45. Canada (CA) → Azerbaijan (AZ)

Batch 10:
46. Mexico (MX) → Azerbaijan (AZ)
47. Cuba (CU) → Azerbaijan (AZ)
48. Dominican Republic (DO) → Azerbaijan (AZ)
49. Brazil (BR) → Azerbaijan (AZ)
50. Argentina (AR) → Azerbaijan (AZ)

Batch 11:
51. Peru (PE) → Azerbaijan (AZ)
52. Colombia (CO) → Azerbaijan (AZ)
53. Chile (CL) → Azerbaijan (AZ)
54. Australia (AU) → Azerbaijan (AZ)
55. New Zealand (NZ) → Azerbaijan (AZ)

Batch 12:
56. Fiji (FJ) → Azerbaijan (AZ)
57. Papua New Guinea (PG) → Azerbaijan (AZ)
58. Samoa (WS) → Azerbaijan (AZ)

Start with Batch 1 now.
```
