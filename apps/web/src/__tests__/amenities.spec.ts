import { describe, it, expect } from 'vitest';
import { AMENITIES, AMENITY_KEYS, getAmenity } from '../lib/amenities';

describe('Catalogue des équipements', () => {
  it('donne une icône et un libellé soigné à chaque équipement connu', () => {
    const kitchen = getAmenity('cuisine_equipee');
    expect(kitchen.fr).toBe('Cuisine équipée');
    expect(kitchen.en).toBe('Equipped kitchen');
    expect(kitchen.icon).toBeTruthy();
  });

  it('couvre tous les équipements des annonces de démonstration et du formulaire', () => {
    const used = ['wifi', 'climatisation', 'cuisine_equipee', 'parking', 'piscine', 'ascenseur', 'securite_24h', 'generateur', 'menage_inclus', 'jardin', 'ventilateur', 'proche_plage'];
    for (const key of used) expect(AMENITY_KEYS).toContain(key);
  });

  it('n\'a pas de doublon et des icônes distinctes', () => {
    expect(new Set(AMENITY_KEYS).size).toBe(AMENITY_KEYS.length);
    expect(new Set(AMENITIES.map((a) => a.icon)).size).toBe(AMENITIES.length);
  });

  it('reste lisible pour un équipement inconnu, au lieu d\'afficher la clé brute', () => {
    const unknown = getAmenity('salle_de_sport');
    expect(unknown.fr).toBe('Salle de sport');
    expect(unknown.icon).toBeTruthy();
  });
});
