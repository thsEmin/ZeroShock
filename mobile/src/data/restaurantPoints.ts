// Where the listed restaurants are, used to notice a visit (Country badges).
// Coordinates: © OpenStreetMap contributors (ODbL), looked up by name. One branch per restaurant;
// restaurants that could not be matched with confidence are left out.
export const restaurantPoints: Record<string, [name: string, lat: number, lng: number][]> = {
  AZ: [
    ["Sumakh", 40.38197, 49.86853],
    ["Şirvanşah Muzey-Restoran", 40.37942, 49.83374],
    ["Qala Divarı", 40.36851, 49.83514],
    ["Firuze Restoranı", 40.37049, 49.83771],
  ],
  TR: [
    ["Kebapçı İskender", 40.99023, 29.02288],
    ["Halil Lahmacun", 40.9897, 29.02454],
    ["Nizam Pide", 41.03489, 28.9823],
    ["Lokanta 1741", 41.01067, 28.97535],
    ["Van Kahvaltı Evi", 41.03051, 28.98247],
    ["Karaköy Güllüoğlu", 41.02489, 28.98096],
    ["Tarihi Sultanahmet Köftecisi Selim Usta", 41.008, 28.97697],
  ],
  AE: [
    ["Al Khayma Heritage Restaurant", 25.26376, 55.30067],
    ["Arabian Tea House", 25.19848, 55.24158],
    ["Zaroob", 25.21351, 55.27768],
    ["Al Mallah", 25.2367, 55.27694],
    ["CÉ LA VI Dubai", 25.20203, 55.27084],
  ],
  FR: [
    ["Le Relais de l’Entrecôte", 48.85464, 2.33277],
    ["Du Pain et des Idées", 48.87125, 2.3629],
    ["Breizh Café", 48.86063, 2.36182],
    ["Bouillon Pigalle", 48.88262, 2.33741],
    ["Au Pied de Cochon", 48.86349, 2.3438],
    ["Stohrer", 48.86525, 2.34682],
    ["Café de Flore", 48.85414, 2.33263],
    ["L’As du Fallafel", 48.85742, 2.35907],
  ],
  ES: [
    ["La Casa del Abuelo", 40.41574, -3.70176],
    ["La Barraca", 40.41998, -3.69873],
    ["Chocolatería San Ginés", 40.41677, -3.7068],
    ["Malacatín", 40.41032, -3.70764],
    ["Casa Dani", 40.42695, -3.68593],
    ["Museo del Jamón", 40.41615, -3.70557],
    ["Bodega de la Ardosa", 40.42377, -3.70177],
    ["Casa Lucio", 40.41209, -3.70967],
  ],
  IT: [
    ["Pizzarium Bonci", 41.9067, 12.44666],
    ["Armando al Pantheon", 41.89906, 12.4762],
    ["Felice a Testaccio", 41.8785, 12.47747],
    ["Supplì Roma", 41.88714, 12.47174],
    ["Gelateria del Teatro", 41.90047, 12.46957],
    ["Nonna Betta", 41.89275, 12.47812],
    ["Pasticceria Regoli", 41.89486, 12.5009],
    ["Trapizzino", 41.90957, 12.52155],
  ],
  GB: [
    ["Simpson’s in the Strand", 51.5105, -0.12064],
    ["The Wolseley", 51.50739, -0.14091],
    ["Fortnum & Mason", 51.50819, -0.13814],
    ["Rules", 51.51083, -0.12319],
  ],
  US: [
    ["Russ & Daughters Cafe", 40.71964, -73.98956],
    ["Katz’s Delicatessen", 40.72234, -73.98735],
    ["Fraunces Tavern", 40.70339, -74.01134],
    ["Tavern on the Green", 40.7722, -73.9776],
  ],
  JP: [
    ["Ramen Honolu", 35.64331, 139.71174],
    ["Sushi Dai", 35.64448, 139.78209],
    ["Shin Hinomoto (Andy’s)", 35.67424, 139.76192],
    ["Shinjuku Tsunahachi", 35.67187, 139.76627],
    ["Maisen Aoyama", 35.66797, 139.71153],
    ["Kanda Matsuya", 35.69612, 139.76878],
  ],
  CN: [
    ["Dadong", 39.90889, 116.40464],
    ["Bianyifang", 39.89506, 116.39435],
    ["Fangzhuanchang No. 69", 39.93415, 116.39685],
    ["Tianchu Miaoxiang", 39.99386, 116.32305],
  ],
  TH: [
    ["Raan Jay Fai", 13.75253, 100.50474],
    ["Methavalai Sorndaeng", 13.75612, 100.50214],
    ["Or Tor Kor Market", 13.79713, 100.54757],
  ],
  EG: [
    ["Koshary Abou Tarek", 30.05025, 31.23773],
    ["Café Riche", 30.04697, 31.23824],
    ["Abou El Sid", 30.05944, 31.22425],
  ],
  MX: [
    ["Taquería Orinoco", 19.41816, -99.15923],
    ["El Cardenal", 19.43472, -99.14608],
    ["Pujol", 19.43363, -99.18545],
    ["Café de Tacuba", 19.43572, -99.13761],
  ],
  MA: [
    ["Dar Yacout", 31.63657, -7.99348],
    ["Al Fassia", 31.63599, -8.01336],
    ["Nomad", 31.62868, -7.98744],
    ["Cafe Clock", 31.61303, -7.98729],
  ],
  CA: [
    ["Pizzeria Libretto", 43.64843, -79.38497],
    ["St. Lawrence Market", 43.64874, -79.37157],
    ["Byblos", 43.64746, -79.38817],
  ],
  ZA: [
    ["GOLD Restaurant", -33.91297, 18.4192],
  ],
  TN: [
    ["Dar El Jeld", 36.79856, 10.16916],
    ["Fondouk El Attarine", 36.79784, 10.17179],
  ],
  CU: [
    ["La Guarida", 23.13834, -82.36834],
    ["San Cristóbal Paladar", 23.136, -82.37319],
    ["El del Frente", 23.13927, -82.35329],
    ["La Bodeguita del Medio", 23.14084, -82.35228],
  ],
  DO: [
    ["Adrián Tropical", 18.46026, -69.90327],
    ["El Mesón de la Cava", 18.45323, -69.93342],
  ],
  BR: [
    ["Bar do Mineiro", -22.9211, -43.18692],
    ["Confeitaria Colombo", -22.90517, -43.17874],
  ],
  AR: [
    ["Café Tortoni", -34.60869, -58.37814],
    ["La Cabrera", -34.58936, -58.4329],
    ["El Preferido de Palermo", -34.58544, -58.42539],
  ],
  PE: [
    ["Astrid y Gastón", -12.09644, -77.03508],
  ],
  CO: [
    ["Andrés Carne de Res", 4.63138, -74.09343],
    ["La Puerta Falsa", 4.59792, -74.07468],
  ],
  CL: [
    ["El Hoyo", -33.45533, -70.67754],
    ["Boragó", -33.38273, -70.58404],
  ],
  AU: [
    ["Bennelong", -33.8575, 151.21468],
    ["Flower Drum", -37.81187, 144.96922],
    ["Attica", -37.87703, 144.99731],
  ],
  NZ: [
    ["Orbit 360° Dining", -36.84846, 174.76218],
    ["Botswana Butchery", -36.84301, 174.76676],
  ],
  FJ: [
    ["Eden Bistro & Bar", -18.11492, 178.43923],
  ],
  PG: [
    ["Duffy Café", -9.43838, 147.21109],
    ["Asia Aromas", -9.47711, 147.14815],
  ],
  WS: [
    ["Paddles Restaurant", -13.83003, -171.75948],
    ["Bistro Tatau", -13.82969, -171.7716],
  ],
};
