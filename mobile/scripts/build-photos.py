# Converts the photos in "../culture shock images" into small JPEGs under assets/photos and
# writes src/data/photos.ts, which links each photo to a restaurant card or an event.
#
#   python -I scripts/build-photos.py      (run from the mobile folder)
#
# Restaurants: (file, name, dish index). A named place has no dish index: what it serves, its
# rating and its diet tags are not known. A photo of a dish has an index into src/data/food.ts.
# Neither means an unidentified place.
# Events: (file, event id in src/data/events.ts).
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT.parent / 'culture shock images'
OUT = ROOT / 'assets' / 'photos'

CITIES = {
    'AZ': ('Azerbaycan bakı', [
        ('passage145.jpg', 'Passage145', None),
        ('qala divari.jpeg', 'Qala Divarı', None),
        ('sirvansahlar.jpg', 'Şirvanşahlar', None),
        ('riviera.png', 'Riviera', None),
        ('terrace.jpg', 'Terrace', None),
    ], [
        ('novruz bayrami.jpg', 'AZ-x5'),
        ('mugam festivali.jpg', 'AZ-p1'),
        ('xalca festivali.jpg', 'AZ-p2'),
        ('azərbaycan-xalq-rəqsləri.jpg', 'AZ-p3'),
    ]),
    'TR': ('Turkiye istanbul', [
        ('lokanta 1741.jpg', 'Lokanta 1741', None),
        ('fish port.jfif', 'Fish Port', None),
        ('filizler koftecisi.webp', 'Filizler Köftecisi', None),
    ], [
        ('hıdırellez.jpg', 'TR-p1'),
        ('istanbul theater.avif', 'TR-p2'),
        ('yatch.jfif', 'TR-p3'),
        ('dilek feneri.jfif', 'TR-p4'),
    ]),
    'AE': ('UAE Dubai', [
        ('khayma heritage.jpeg', 'Khayma Heritage', None),
        ('cou cou.jfif', 'Cou Cou', None),
        ('ce la vi.webp', 'CÉ LA VI', None),
    ], [
        ('BurJuman-Mall-Food-Festival-_1.jpg', 'AE-x7'),
        ('ramadan street food.webp', 'AE-x4'),
        ('al fahidi.jpg', 'AE-p1'),
    ]),
    'FR': ('France Paris', [
        ('cafe de i homme.jfif', "Café de l'Homme", None),
        ('restaurant-6-newyork-paris.jpg', '6 New York', None),
        ('Comptoir Principal.webp', 'Comptoir Principal', None),
        ('restaurant.jfif', None, None),
    ], [
        ('bastille day.jfif', 'FR-x7'),
        ('fete de la musique.webp', 'FR-x6'),
        ('fashion week.jfif', 'FR-p1'),
        ('nuit blanche carnival.jpg', 'FR-p2'),
    ]),
    'ES': ('Spain Madrid', [
        ('casa alberto.jpg', 'Casa Alberto', None),
        ('La bola madrid.jfif', 'La Bola', None),
        ('el bastion del cocido.jpg', 'El Bastión del Cocido', None),
        ('restaurant madrid 1.jfif', None, None),
    ], [
        ('semana santa.webp', 'ES-x5'),
        ('fiestas de san isidro.jfif', 'ES-x6'),
        ('carnaval de madrid.jpg', 'ES-p1'),
    ]),
    'IT': ('Italy Rome', [
        ('roscioli.webp', 'Roscioli', None),
        ('da enzo.jpg', 'Da Enzo', None),
        ('la matriciana.jfif', 'La Matriciana', None),
        ('trattoria vecchia.avif', 'Trattoria Vecchia', None),
    ], [
        ('natale di roma.webp', 'IT-x7'),
        ('festa de noantri.jpg', 'IT-p1'),
    ]),
    'GB': ('UK london', [
        ('simpsons in the strand.jpeg', "Simpson's in the Strand", None),
        ('the wolseley.jpg', 'The Wolseley', None),
        ('fortnum and mason.webp', 'Fortnum & Mason', None),
        ('rules covent garden.jfif', 'Rules', None),
    ], [
        ('london new years.jfif', 'GB-x3'),
        ('rhs chelsea flower show.avif', 'GB-x5'),
        ('trooping the colour.jpg', 'GB-x6'),
        ('notting hill carnival.webp', 'GB-x8'),
    ]),
    'US': ('United States New York', [
        ('russ & daughters cafe.jpg', 'Russ & Daughters Cafe', None),
        ('katz delicatessen.webp', "Katz's Delicatessen", None),
        ('fraunces tavern.jpg', 'Fraunces Tavern', None),
        ('tavern on the green.webp', 'Tavern on the Green', None),
    ], [
        ('times square.webp', 'US-x4'),
        ('macy_s thanksgiving day.webp', 'US-x10'),
        ('summerstage nyc.jfif', 'US-p1'),
        ('village halloween parade.jpg', 'US-p2'),
    ]),
    'JP': ('Japan tokyo', [
        ('isehiro.jpg', 'Isehiro', None),
        ('tempura abe honten.webp', 'Tempura Abe Honten', None),
        ('renga tei.jfif', 'Rengatei', None),
        ('donguri.jpg', 'Donguri', None),
    ], [
        ('sanja matsuri.jpg', 'JP-x7'),
        ('AnimeJapan.jpg', 'JP-p1'),
        ('Fukagawa Hachiman Matsuri.jpg', 'JP-p2'),
        ('kanda-matsuri.jpg', 'JP-p3'),
        ('Tokyo Winter Illuminations.jpg', 'JP-p4'),
    ]),
    'CN': ('China Beijing', [
        ('QUANJUDE.jpg', 'Quanjude', None),
        ('Bianyifang_Roast_Duck_.jpg', 'Bianyifang', None),
        ('Donglaishun.jfif', 'Donglaishun', None),
        ('siji minfu.jpg', 'Siji Minfu', None),
    ], [
        ('Lantern Festival.jfif', 'CN-x4'),
        ('Dragon Boat Festival.avif', 'CN-x7'),
        ('Changdian Temple Fair.jfif', 'CN-p1'),
        ('Qingming Festival.jfif', 'CN-p2'),
        ('Xiangshan Red Leaves Festival.jfif', 'CN-p3'),
    ]),
    'TH': ('Thailand Bangkok', [
        ('ICONSIAM Thai Street Food.jpg', 'ICONSIAM Thai Street Food', None),
        ('Methavalai Sorndaeng.jpg', 'Methavalai Sorndaeng', None),
        ('Jim Thompson, A Thai Restaurant.jpg', 'Jim Thompson, A Thai Restaurant', None),
        ('Ruen Mallika Sukhumvit.jfif', 'Ruen Mallika', None),
        ('Thai Niyom Cuisine.jfif', 'Thai Niyom Cuisine', None),
        ('Sala Rim Naam.jpeg', 'Sala Rim Naam', None),
        ('Issaya Siamese Club.webp', 'Issaya Siamese Club', None),
    ], [
        ('Bangkok Design Week.jpg', 'TH-x5'),
        ('Songkran Festival.jfif', 'TH-x7'),
        ('. Loy Krathong.jfif', 'TH-x9'),
        ('Bangkok International Festival.jfif', 'TH-p1'),
    ]),
    'EG': ('Egypt Cairo', [
        ('Café Riche.jpg', 'Café Riche', None),
        ('Abou El Sid Restaurant.jpg', 'Abou El Sid', None),
        ('Sobhy Kaber.avif', 'Sobhy Kaber', None),
        ('Mamai Restaurant.jfif', 'Mamai', None),
        ('Tasha Restaurant.webp', 'Tasha', None),
    ], [
        ('Cairo International Book Fair.jpg', 'EG-x3'),
        ('Ramadan Nights.jpeg', 'EG-x4'),
        ('Cairo International Film Festivali.jfif', 'EG-x9'),
        ('Downtown Contemporary Arts Festiva.jfif', 'EG-p1'),
    ]),
    'MX': ('Mexico Mexico city', [
        ('Los Panchos Restaurant.jfif', 'Los Panchos', None),
        ('Pujol.webp', 'Pujol', None),
        ('Café De Tacuba.jpg', 'Café de Tacuba', None),
        ('Azul Historico.jpg', 'Azul Histórico', None),
    ], [
        ('Mexican Independence Day.webp', 'MX-x7'),
        ('Día de Muertos.jfif', 'MX-x8'),
        ('Día de la Virgen de Guadalupe.jpg', 'MX-x9'),
        ('Festival del Centro Histórico.jfif', 'MX-p1'),
    ]),
    'MA': ('Morocco Marrakesh', [
        ('Tagine.jpg', None, None),
        ('Tanjia Marrakchia.jfif', None, None),
        ('Harira.avif', None, None),
        ('Msemen.jpg', None, None),
        ('Zaalouk.webp', None, None),
    ], [
        ('Jemaa el-Fna Evening Performances.jpg', 'MA-x1'),
        ('National Festival of Popular Arts.jpg', 'MA-x8'),
        ('Marrakech Magic Festival.jfif', 'MA-x2'),
    ]),
    'CA': ('Canada Toronto', [
        ('The Lakeview Diner..jpg', 'The Lakeview Diner', None),
        ('Richmond Station..jfif', 'Richmond Station', None),
        ('Edulis Restaurant..avif', 'Edulis', None),
        ('Canoe.jfif', 'Canoe', None),
        ('The Senator..jfif', 'The Senator', None),
        ('360-restaurant-interior.jpg', '360 Restaurant', None),
        ('Antler Kitchen & Bar..jpg', 'Antler Kitchen & Bar', None),
    ], [
        ('Distillery Winter Village (Christmas Market).jfif', 'CA-x2'),
        ('Toronto Caribbean Carnival (Caribana).jpg', 'CA-x7'),
        ('Canadian National Exhibition (CNE).webp', 'CA-x8'),
        ('Nuit Blanche.jpg', 'CA-p1'),
    ]),
}


def save(src: Path, dest: Path, long_side: int) -> None:
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    im.thumbnail((long_side, long_side), Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, 'JPEG', quality=74, optimize=True, progressive=True)


def ts(s):
    return 'null' if s is None else "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"


rest_lines, dish_lines, event_lines = [], [], []
for cc, (folder, rests, events) in CITIES.items():
    rows = []
    for i, (file, name, dish) in enumerate(rests):
        rel = f'restaurants/{cc}-{i + 1}.jpg'
        save(SRC / folder / 'restoran' / file, OUT / rel, 640)
        img = f"require('../../assets/photos/{rel}')"
        if dish is not None:
            dish_lines.append(f"  '{cc}-{dish}': {img},")
        else:
            rows.append(f"{{ name: {ts(name)}, photo: {img} }}")
    if rows:
        rest_lines.append(f'  {cc}: [' + ''.join('\n    ' + r + ',' for r in rows) + '\n  ],')
    for file, eid in events:
        rel = f'events/{eid}.jpg'
        save(SRC / folder / 'events' / file, OUT / rel, 960)
        event_lines.append(f"  '{eid}': require('../../assets/photos/{rel}'),")

(ROOT / 'src' / 'data' / 'photos.ts').write_text(
    '// GENERATED by scripts/build-photos.py from "culture shock images". Edit the script, not this file.\n'
    '/** Restaurants shown in the photos. null = the photo does not say which place it is. */\n'
    'export const placePhotos: Record<string, { name: string | null; photo: number }[]> = {\n'
    + '\n'.join(rest_lines) + '\n};\n\n'
    '/** Photos of dishes, keyed by country and dish index in ./food. */\n'
    'export const dishPhotos: Record<string, number> = {\n'
    + '\n'.join(dish_lines) + '\n};\n\n'
    '/** Event photos keyed by event id in ./events. */\n'
    'export const eventPhotos: Record<string, number> = {\n'
    + '\n'.join(event_lines) + '\n};\n',
    encoding='utf-8',
)
print('done')
