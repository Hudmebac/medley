import type { OfflineSummary } from '../game/game';

export type PanelId =
  | 'islands' | 'creatures' | 'breed' | 'build' | 'market' | 'quests' | 'music' | 'events' | 'circle' | 'settings' | 'more' | null;

export interface UiState {
  panel: PanelId;
  creaturesTab: 'owned' | 'journal';
  creatureFilter: 'all' | 'favorite' | 'away';
  creatureDetail: string | null;
  foodPickerFor: string | null;
  assignPickerFor: string | null;
  buildTab: string;
  buildSearch: string;
  buildAffordOnly: boolean;
  marketTab: 'eggs' | 'food' | 'stars' | 'skins';
  questsTab: 'story' | 'daily' | 'weekly' | 'achievements' | 'event' | 'claimed';
  breedStructure: string | null;
  breedA: string | null;
  breedB: string | null;
  circleTab: 'friends' | 'leaderboard' | 'gifts' | 'profile';
  eventTab: 'overview' | 'shop' | 'rewards';
  exportedCode: string | null;
  shareCode: string | null;
  /** Creature uid whose "sound" picker is open in the Sounds panel. */
  voicePickerFor: string | null;
  titleHidden: boolean;
  discovery: { speciesId: string; creatureUid: string; isNew: boolean; viaBreed?: boolean } | null;
  offline: OfflineSummary | null;
  confirm: { title: string; text: string; yes: string; onYes: () => void } | null;
  prompt: { title: string; label: string; value: string; maxLength: number; ok: string; onOk: (v: string) => void } | null;
  info: { title: string; html: string } | null;
}

export function createUiState(): UiState {
  return {
    panel: null,
    creaturesTab: 'owned',
    creatureFilter: 'all',
    creatureDetail: null,
    foodPickerFor: null,
    assignPickerFor: null,
    buildTab: 'all',
    buildSearch: '',
    buildAffordOnly: false,
    marketTab: 'eggs',
    questsTab: 'story',
    breedStructure: null,
    breedA: null,
    breedB: null,
    circleTab: 'friends',
    eventTab: 'overview',
    exportedCode: null,
    shareCode: null,
    voicePickerFor: null,
    titleHidden: false,
    discovery: null,
    offline: null,
    confirm: null,
    prompt: null,
    info: null,
  };
}
