import { CompletedAuctionRecord, VoiceSettings } from '../types';

const KEYS = {
  MANAGER_NAME: 'crickauction_manager_name',
  VOICE: 'crickauction_voice_settings',
  HISTORY: 'crickauction_history',
  GAME_STATS: 'crickauction_minigame_stats',
};

export interface MiniGameStats {
  gridBest: number;
  higherLowerBest: number;
  careerPathSolved: number;
  oddOneOutBest: number;
}

export function loadManagerName(): string {
  try {
    return localStorage.getItem(KEYS.MANAGER_NAME) || 'Manager';
  } catch {
    return 'Manager';
  }
}

export function saveManagerName(name: string) {
  try {
    localStorage.setItem(KEYS.MANAGER_NAME, name.trim() || 'Manager');
  } catch {
    // Ignore storage errors
  }
}

export function loadVoiceSettings(): VoiceSettings {
  const defaults: VoiceSettings = {
    soundEnabled: true,
    voiceEnabled: true,
    rate: 1.05,
    pitch: 1.0,
    voiceURI: '',
  };
  try {
    const raw = localStorage.getItem(KEYS.VOICE);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}

export function saveVoiceSettings(settings: VoiceSettings) {
  try {
    localStorage.setItem(KEYS.VOICE, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadAuctionHistory(): CompletedAuctionRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCompletedAuction(record: CompletedAuctionRecord) {
  try {
    const existing = loadAuctionHistory().filter((r) => r.id !== record.id);
    const updated = [record, ...existing].slice(0, 25);
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

export function loadMiniGameStats(): MiniGameStats {
  const defaults: MiniGameStats = {
    gridBest: 0,
    higherLowerBest: 0,
    careerPathSolved: 0,
    oddOneOutBest: 0,
  };
  try {
    const raw = localStorage.getItem(KEYS.GAME_STATS);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}

export function saveMiniGameStats(stats: MiniGameStats) {
  try {
    localStorage.setItem(KEYS.GAME_STATS, JSON.stringify(stats));
  } catch {
    // Ignore
  }
}
