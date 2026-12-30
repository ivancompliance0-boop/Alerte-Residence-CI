/**
 * Utilitaires géographiques et constantes pour la Côte d'Ivoire & Abidjan
 */

export interface LatLng {
  latitude: number;
  longitude: number;
}

// Bounding box approximative de la Côte d'Ivoire
export const CI_BOUNDS = {
  minLat: 4.30,
  maxLat: 10.75,
  minLng: -8.60,
  maxLng: -2.50,
};

// Centre par défaut : Abidjan, Plateau / Cocody
export const DEFAULT_ABIDJAN_CENTER = {
  latitude: 5.3484,
  longitude: -4.0270,
  zoom: 13,
};

// Communes majeures d'Abidjan et villes de Côte d'Ivoire avec coordonnées
export const CI_COMMUNES = [
  { name: 'Cocody', lat: 5.3599, lng: -3.9870 },
  { name: 'Plateau', lat: 5.3255, lng: -4.0197 },
  { name: 'Marcory', lat: 5.3048, lng: -3.9818 },
  { name: 'Yopougon', lat: 5.3364, lng: -4.0805 },
  { name: 'Treichville', lat: 5.3014, lng: -4.0083 },
  { name: 'Koumassi', lat: 5.2952, lng: -3.9525 },
  { name: 'Port-Bouët', lat: 5.2570, lng: -3.9318 },
  { name: 'Abobo', lat: 5.4164, lng: -4.0197 },
  { name: 'Adjamé', lat: 5.3587, lng: -4.0273 },
  { name: 'Attécoubé', lat: 5.3342, lng: -4.0381 },
  { name: 'Bingerville', lat: 5.3558, lng: -3.8953 },
  { name: 'Songon', lat: 5.3167, lng: -4.2667 },
  { name: 'Grand-Bassam', lat: 5.2104, lng: -3.7388 },
  { name: 'Yamoussoukro', lat: 6.8276, lng: -5.2893 },
  { name: 'Bouaké', lat: 7.6900, lng: -5.0300 },
  { name: 'San-Pédro', lat: 4.7485, lng: -6.6363 },
  { name: 'Korhogo', lat: 9.4580, lng: -5.6296 },
  { name: 'Daloa', lat: 6.8774, lng: -6.4502 },
];

// Villes de Côte d'Ivoire proposées à la recherche. Abidjan regroupe ses communes ;
// les autres villes n'ont qu'une zone, qui porte leur nom.
const ABIDJAN_COMMUNES = [
  'Cocody',
  'Plateau',
  'Marcory',
  'Yopougon',
  'Treichville',
  'Koumassi',
  'Port-Bouët',
  'Abobo',
  'Adjamé',
  'Attécoubé',
  'Bingerville',
  'Songon',
];

export const CI_CITIES: { name: string; communes: string[] }[] = [
  { name: 'Abidjan', communes: ABIDJAN_COMMUNES },
  ...CI_COMMUNES.filter((c) => !ABIDJAN_COMMUNES.includes(c.name)).map((c) => ({ name: c.name, communes: [c.name] })),
];

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Communes couvertes par une ville. Une ville inconnue est traitée comme une commune. */
export function communesOfCity(city: string): string[] {
  const found = CI_CITIES.find((c) => sameName(c.name, city));
  return found ? found.communes : [city.trim()];
}

/** Ville à laquelle appartient une commune (la commune elle-même si elle n'est rattachée à aucune). */
export function cityOfCommune(commune: string): string {
  const found = CI_CITIES.find((c) => c.communes.some((name) => sameName(name, commune)));
  return found ? found.name : commune.trim();
}

/**
 * Vérifie si des coordonnées se situent en Côte d'Ivoire
 */
export function isWithinIvoryCoast(lat: number, lng: number): boolean {
  return (
    lat >= CI_BOUNDS.minLat &&
    lat <= CI_BOUNDS.maxLat &&
    lng >= CI_BOUNDS.minLng &&
    lng <= CI_BOUNDS.maxLng
  );
}

/**
 * Calcule la distance en mètres entre deux points géographiques (Formule de Haversine)
 */
export function calculateHaversineDistanceMeters(p1: LatLng, p2: LatLng): number {
  const R = 6371000; // Rayon de la Terre en mètres
  const dLat = ((p2.latitude - p1.latitude) * Math.PI) / 180;
  const dLng = ((p2.longitude - p1.longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((p1.latitude * Math.PI) / 180) *
      Math.cos((p2.latitude * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Trouve la commune la plus proche à partir de coordonnées GPS
 */
export function findNearestCommune(lat: number, lng: number): string {
  let minDistance = Infinity;
  let nearest = 'Abidjan';

  for (const c of CI_COMMUNES) {
    const dist = calculateHaversineDistanceMeters(
      { latitude: lat, longitude: lng },
      { latitude: c.lat, longitude: c.lng },
    );
    if (dist < minDistance) {
      minDistance = dist;
      nearest = c.name;
    }
  }

  return nearest;
}
