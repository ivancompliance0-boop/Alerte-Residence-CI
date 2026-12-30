import {
  AirVent,
  ArrowUpDown,
  CarFront,
  Check,
  CookingPot,
  Fan,
  ShieldCheck,
  Sparkles,
  Trees,
  Tv,
  Umbrella,
  WashingMachine,
  Waves,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export interface Amenity {
  key: string;
  icon: LucideIcon;
  fr: string;
  en: string;
}

/**
 * Catalogue des équipements : une icône précise et un libellé soigné pour chaque clé
 * enregistrée sur une annonce. L'ordre est celui proposé dans le formulaire d'annonce.
 */
export const AMENITIES: Amenity[] = [
  { key: 'wifi', icon: Wifi, fr: 'Wi-Fi', en: 'Wi-Fi' },
  { key: 'climatisation', icon: AirVent, fr: 'Climatisation', en: 'Air conditioning' },
  { key: 'ventilateur', icon: Fan, fr: 'Ventilateur', en: 'Fan' },
  { key: 'cuisine_equipee', icon: CookingPot, fr: 'Cuisine équipée', en: 'Equipped kitchen' },
  { key: 'television', icon: Tv, fr: 'Télévision', en: 'Television' },
  { key: 'lave_linge', icon: WashingMachine, fr: 'Lave-linge', en: 'Washing machine' },
  { key: 'parking', icon: CarFront, fr: 'Parking', en: 'Parking' },
  { key: 'piscine', icon: Waves, fr: 'Piscine', en: 'Swimming pool' },
  { key: 'jardin', icon: Trees, fr: 'Jardin', en: 'Garden' },
  { key: 'ascenseur', icon: ArrowUpDown, fr: 'Ascenseur', en: 'Lift' },
  { key: 'securite_24h', icon: ShieldCheck, fr: 'Sécurité 24h/24', en: '24/7 security' },
  { key: 'generateur', icon: Zap, fr: 'Groupe électrogène', en: 'Backup generator' },
  { key: 'menage_inclus', icon: Sparkles, fr: 'Ménage inclus', en: 'Cleaning included' },
  { key: 'proche_plage', icon: Umbrella, fr: 'Proche de la plage', en: 'Near the beach' },
];

const BY_KEY = new Map(AMENITIES.map((a) => [a.key, a]));

/** Clés proposées à l'hôte lorsqu'il crée ou modifie une annonce. */
export const AMENITY_KEYS = AMENITIES.map((a) => a.key);

/** Renvoie l'équipement du catalogue, ou une entrée générique lisible pour une clé inconnue. */
export function getAmenity(key: string): Amenity {
  const known = BY_KEY.get(key);
  if (known) return known;
  const label = key.replace(/_/g, ' ');
  const pretty = label.charAt(0).toUpperCase() + label.slice(1);
  return { key, icon: Check, fr: pretty, en: pretty };
}
