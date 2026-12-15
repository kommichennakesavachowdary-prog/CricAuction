import { CompletedAuctionRecord, GameThemeId, VoiceSettings } from '../types';

const KEYS = {
  MANAGER_NAME: 'crickauction_manager_name',
  VOICE: 'crickauction_voice_settings',
  HISTORY: 'crickauction_history',
  GAME_STATS: 'crickauction_minigame_stats',
  THEME: 'crickauction_theme',
  TROPHIES: 'crickauction_trophies',
};

export interface TrophyRecord {
  id: string;
  championCode: string;
  championName: string;
  runnerUpCode: string;
  modeName: string;
  mvpName: string;
  wonByUser: boolean;
  timestamp: number;
}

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

export function loadTheme(): GameThemeId {
  try {
    const val = localStorage.getItem(KEYS.THEME) as GameThemeId | null;
    if (val === 'GOLD_STADIUM' || val === 'CRIMSON_NIGHT' || val === 'EMERALD_ARENA') {
      return val;
    }
    return 'GOLD_STADIUM';
  } catch {
    return 'GOLD_STADIUM';
  }
}

export function saveTheme(theme: GameThemeId) {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // Ignore
  }
}

export function loadTrophies(): TrophyRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.TROPHIES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveTrophy(trophy: TrophyRecord) {
  try {
    const existing = loadTrophies().filter((t) => t.id !== trophy.id);
    localStorage.setItem(KEYS.TROPHIES, JSON.stringify([trophy, ...existing].slice(0, 30)));
  } catch {
    // Ignore
  }
}
