import type { ElementId } from '../core/types';

export interface ElementDef {
  id: ElementId;
  name: string;
  color: string;
  glow: string;
  icon: string;
  description: string;
  habitatName: string;
  /** Opposing element for flavour and quest hints. */
  opposite: ElementId;
}

export const ELEMENT_IDS: ElementId[] = [
  'nature', 'fire', 'water', 'earth', 'air', 'ice', 'electric', 'light', 'shadow', 'crystal', 'cosmic', 'magic',
];

export const ELEMENTS: Record<ElementId, ElementDef> = {
  nature: { id: 'nature', name: 'Nature', color: '#57c84d', glow: '#a8ff8a', icon: 'el-nature', description: 'Growth, melody and living things.', habitatName: 'Verdant Grove', opposite: 'fire' },
  fire: { id: 'fire', name: 'Fire', color: '#ff6b35', glow: '#ffb36b', icon: 'el-fire', description: 'Passion, rhythm and bright brass.', habitatName: 'Ember Forge', opposite: 'water' },
  water: { id: 'water', name: 'Water', color: '#3fa9f5', glow: '#8fd8ff', icon: 'el-water', description: 'Flow, harmony and deep feeling.', habitatName: 'Crystal Lagoon', opposite: 'fire' },
  earth: { id: 'earth', name: 'Earth', color: '#c08a52', glow: '#e6b980', icon: 'el-earth', description: 'Steady beats and patient growth.', habitatName: 'Verdant Grove', opposite: 'air' },
  air: { id: 'air', name: 'Air', color: '#9ad9ea', glow: '#d6f6ff', icon: 'el-air', description: 'Lightness, whistles and high flying notes.', habitatName: 'Zenith Aerie', opposite: 'earth' },
  ice: { id: 'ice', name: 'Ice', color: '#8fe3ff', glow: '#d9f7ff', icon: 'el-ice', description: 'Crystal-clear tones that ring like glass.', habitatName: 'Crystal Lagoon', opposite: 'fire' },
  electric: { id: 'electric', name: 'Electric', color: '#ffd23f', glow: '#fff3a0', icon: 'el-electric', description: 'Sparkling pulses and buzzing synths.', habitatName: 'Ember Forge', opposite: 'earth' },
  light: { id: 'light', name: 'Light', color: '#ffe08a', glow: '#fff6cf', icon: 'el-light', description: 'Radiance, chimes and dawn songs.', habitatName: 'Lumen Sanctum', opposite: 'shadow' },
  shadow: { id: 'shadow', name: 'Shadow', color: '#8d6be0', glow: '#bca2ff', icon: 'el-shadow', description: 'Mystery, low drones and midnight grooves.', habitatName: 'Umbra Den', opposite: 'light' },
  crystal: { id: 'crystal', name: 'Crystal', color: '#e58bea', glow: '#ffd0fb', icon: 'el-crystal', description: 'Resonant, ringing tones with perfect pitch.', habitatName: 'Crystal Lagoon', opposite: 'earth' },
  cosmic: { id: 'cosmic', name: 'Cosmic', color: '#6c7bff', glow: '#b5c0ff', icon: 'el-cosmic', description: 'Vast, swirling soundscapes from the stars.', habitatName: 'Zenith Aerie', opposite: 'nature' },
  magic: { id: 'magic', name: 'Magic', color: '#ff5fa2', glow: '#ffb3d1', icon: 'el-magic', description: 'Playful spells and impossible melodies.', habitatName: 'Lumen Sanctum', opposite: 'electric' },
};

/** Habitat families: which elements a habitat type houses. */
export const HABITAT_GROUPS: Record<string, ElementId[]> = {
  grove: ['nature', 'earth', 'air'],
  forge: ['fire', 'electric', 'earth'],
  lagoon: ['water', 'ice', 'crystal'],
  sanctum: ['light', 'cosmic', 'magic'],
  umbra: ['shadow', 'magic', 'earth'],
  aerie: ['air', 'light', 'cosmic', 'electric'],
};
