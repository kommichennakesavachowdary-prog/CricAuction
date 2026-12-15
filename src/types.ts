export type LeagueId = 'IPL' | 'HUNDRED';

export type AuctionModeId =
  | 'MINI_2027'
  | 'IPL_2025'
  | 'VINTAGE_2018'
  | 'MEGA'
  | 'CLASSIC'
  | 'SPRINT'
  | 'LEGENDS'
  | 'HUNDRED_2026';

export type PlayerRole = 'Batsman' | 'Wicket-Keeper' | 'All-Rounder' | 'Bowler';

export type AuctionSet =
  | 'MARQUEE'
  | 'BA1'
  | 'AL1'
  | 'WK1'
  | 'FA1'
  | 'SP1'
  | 'UBA1'
  | 'UAL1'
  | 'UBW1'
  | 'VINTAGE'
  | 'LEGENDS'
  | 'HUNDRED';

export type BotArchetype =
  | 'AGGRESSIVE_SPINE'
  | 'BALANCED_SPREAD'
  | 'SPIN_CONTROL'
  | 'PACE_FIREPOWER';

export interface PlayerStats {
  matches: number;
  runs: number;
  avg: number;
  sr: number;
  wickets: number;
  econ: number;
  sixes?: number;
}

export interface Player {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  isOverseas: boolean;
  role: PlayerRole;
  set: AuctionSet;
  basePrice: number; // IPL: Lakhs (100 = 1 Cr); HUNDRED: £k (1000 = £1M)
  rating: number; // 1-100
  stats: PlayerStats;
  note: string;
  leagues: LeagueId[];
  modes?: AuctionModeId[];
  iplTeams?: string[];
  previousTeam?: string; // For RTM eligibility
}

export interface RosterPlayer extends Player {
  soldPrice: number;
  acquiredVia: 'AUCTION' | 'RETAINED' | 'TRADED' | 'RTM';
}

export interface FranchiseTemplate {
  code: string;
  name: string;
  short: string;
  league: LeagueId;
  primary: string;
  secondary: string;
  aiGmName: string;
  archetype: BotArchetype;
  hashtags: string;
  defaultRtm: number;
}

export interface TeamState {
  code: string;
  name: string;
  short: string;
  league: LeagueId;
  primary: string;
  secondary: string;
  managerName: string;
  isHuman: boolean;
  peerId?: string;
  archetype: BotArchetype;
  purse: number;
  initialPurse: number;
  rtmRemaining: number;
  roster: RosterPlayer[];
  playingXiIds: string[];
  passedCurrent: boolean;
}

export interface AuctionModeConfig {
  id: AuctionModeId;
  league: LeagueId;
  name: string;
  badge: string;
  description: string;
  salaryCap: number;
  minSquad: number;
  maxSquad: number;
  maxOverseas: number;
  maxXiOverseas: number;
  minBasePrice: number;
  rtmEnabled: boolean;
  hasRetentions: boolean;
  category: 'Full Squads' | 'Quick & Retro' | 'UK League';
}

export interface BidEntry {
  id: string;
  teamCode: string;
  amount: number;
  timestamp: number;
}

export interface ActivityEntry {
  id: string;
  type: 'BID' | 'SOLD' | 'UNSOLD' | 'RTM' | 'TRADE' | 'SYSTEM';
  player?: Player;
  teamCode?: string;
  managerName?: string;
  amount?: number;
  acquiredVia?: 'AUCTION' | 'RTM' | 'TRADED';
  message: string;
  timestamp: number;
}

export interface VoiceSettings {
  soundEnabled: boolean;
  voiceEnabled: boolean;
  rate: number;
  pitch: number;
  voiceURI: string;
}

export interface RoomSettings {
  timerSeconds: 5 | 10 | 15 | 20;
  isPublic: boolean;
}

export interface CompletedAuctionRecord {
  id: string;
  roomCode: string;
  modeId: AuctionModeId;
  modeName: string;
  league: LeagueId;
  isMultiplayer: boolean;
  userTeamCode: string;
  managerName: string;
  completedAt: number;
  teams: TeamState[];
  topBuys: Array<{
    playerName: string;
    role: PlayerRole;
    country: string;
    teamCode: string;
    price: number;
  }>;
  winnerTeamCode: string;
  winnerScore: number;
}

export type GameThemeId = 'GOLD_STADIUM' | 'CRIMSON_NIGHT' | 'EMERALD_ARENA';

export interface SquadEvaluation {
  teamCode: string;
  overall: number;
  batting: number;
  pace: number;
  spin: number;
  allRounders: number;
  wicketKeeping: number;
  purseEfficiency: number;
  strengths: string[];
  gaps: string[];
  verdict: string;
}
