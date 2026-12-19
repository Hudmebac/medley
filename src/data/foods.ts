import type { FoodDef } from '../core/types';

export const FOODS: Record<string, FoodDef> = {
  sunberry: {
    id: 'sunberry', name: 'Sunberry', description: 'A warm little berry that hums when ripe.', kind: 'crop', tier: 1,
    xp: 14, happiness: 8, seconds: 30, priceCoins: 14, icon: 'food-sunberry', color: '#ff6b6b',
  },
  glowcorn: {
    id: 'glowcorn', name: 'Glowcorn', description: 'Pops with a soft golden light.', kind: 'crop', tier: 1,
    xp: 24, happiness: 10, seconds: 60, priceCoins: 24, icon: 'food-glowcorn', color: '#ffd166',
  },
  emberroot: {
    id: 'emberroot', name: 'Emberroot', description: 'Spicy root that keeps creatures toasty.', kind: 'crop', tier: 2,
    xp: 48, happiness: 13, seconds: 120, priceCoins: 44, icon: 'food-emberroot', color: '#f4845f',
  },
  moonmelon: {
    id: 'moonmelon', name: 'Moonmelon', description: 'Cool, silvery and sweet.', kind: 'crop', tier: 2,
    xp: 56, happiness: 16, seconds: 150, priceCoins: 56, icon: 'food-moonmelon', color: '#7bdff2',
  },
  crystalpear: {
    id: 'crystalpear', name: 'Crystalpear', description: 'Crunchy as glass, sweet as summer.', kind: 'crop', tier: 3,
    xp: 130, happiness: 24, seconds: 300, priceCoins: 110, icon: 'food-crystalpear', color: '#b8f2e6',
  },
  berrytart: {
    id: 'berrytart', name: 'Berry Tart', description: 'Baked sunberries in a flaky shell.', kind: 'meal', tier: 1,
    xp: 55, happiness: 18, seconds: 40, priceCoins: 0, icon: 'food-berrytart', color: '#ff8fab',
    ingredients: [{ foodId: 'sunberry', count: 2 }],
  },
  glowloaf: {
    id: 'glowloaf', name: 'Glowloaf', description: 'Warm corn bread that glows from within.', kind: 'meal', tier: 1,
    xp: 90, happiness: 22, seconds: 60, priceCoins: 0, icon: 'food-glowloaf', color: '#ffd166',
    ingredients: [{ foodId: 'glowcorn', count: 2 }, { foodId: 'sunberry', count: 1 }],
  },
  melodybisque: {
    id: 'melodybisque', name: 'Melody Bisque', description: 'A silky soup said to improve your pitch.', kind: 'meal', tier: 2,
    xp: 180, happiness: 30, seconds: 120, priceCoins: 0, icon: 'food-melodybisque', color: '#7bdff2',
    ingredients: [{ foodId: 'moonmelon', count: 1 }, { foodId: 'glowcorn', count: 2 }],
  },
  starfeast: {
    id: 'starfeast', name: 'Starfeast', description: 'A banquet for a legendary appetite.', kind: 'meal', tier: 3,
    xp: 520, happiness: 50, seconds: 240, priceCoins: 0, icon: 'food-starfeast', color: '#c77dff',
    ingredients: [{ foodId: 'crystalpear', count: 1 }, { foodId: 'moonmelon', count: 1 }, { foodId: 'emberroot', count: 1 }],
  },
  honeydrop: {
    id: 'honeydrop', name: 'Honeydrop', description: 'A tiny drop of pure joy. Instantly ready.', kind: 'treat', tier: 1,
    xp: 40, happiness: 35, seconds: 0, priceCoins: 0, priceGems: 2, icon: 'food-honeydrop', color: '#ffc857',
  },
  prismmacaron: {
    id: 'prismmacaron', name: 'Prism Macaron', description: 'A shimmering treat for the most spoiled singers.', kind: 'treat', tier: 3,
    xp: 700, happiness: 70, seconds: 0, priceCoins: 0, priceGems: 5, icon: 'food-prismmacaron', color: '#ff9ff3',
  },
};

export const FOOD_IDS = Object.keys(FOODS);
export const CROP_IDS = FOOD_IDS.filter((id) => FOODS[id].kind === 'crop');
export const MEAL_IDS = FOOD_IDS.filter((id) => FOODS[id].kind === 'meal');
export const TREAT_IDS = FOOD_IDS.filter((id) => FOODS[id].kind === 'treat');
