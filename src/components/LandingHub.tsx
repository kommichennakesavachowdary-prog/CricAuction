import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  Clock,
  Flame,
  Gamepad2,
  Globe,
  History,
  Lock,
  Music,
  Play,
  Plus,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { AUCTION_MODES, getModeConfig } from '../data/modes';
import { getFranchisesForLeague } from '../data/franchises';
import { getRetainedRoster } from '../data/retentions';
import { AuctionModeId, CompletedAuctionRecord, LeagueId } from '../types';
import { formatCurrency, formatTimeAgo } from '../utils/currency';
import { getTeamAnthemInfo, playTeamAnthem } from '../engine/audio';
import { TeamCrest } from './TeamCrest';
import { AppRoute } from './Navbar';

interface LandingHubProps {
  managerName: string;
  onUpdateManagerName: (name: string) => void;
  selectedLeague: LeagueId;
  onSelectLeague: (league: LeagueId) => void;
  selectedMode: AuctionModeId;
  onSelectMode: (mode: AuctionModeId) => void;
  selectedTeamCode: string;
  onSelectTeamCode: (code: string) => void;
  onStartSoloAuction: () => void;
  onOpenPreTrade: () => void;
  onCreateMultiplayerRoom: (isPublic: boolean) => void;
  onJoinMultiplayerRoom: (roomCode: string, teamCode: string) => void;
  history: CompletedAuctionRecord[];
  trophyCount: number;
  onViewSummaryRecord: (record: CompletedAuctionRecord) => void;
  onPlaySummaryTournament: (record: CompletedAuctionRecord) => void;
  onNavigate: (route: AppRoute) => void;
}

const SAMPLE_SIGNINGS = [
  { player: 'Virat Kohli', team: 'RCB', price: '₹21 Cr', league: 'IPL' },
  { player: 'Jasprit Bumrah', team: 'MI', price: '₹18 Cr', league: 'IPL' },
  { player: 'Heinrich Klaasen', team: 'SRH', price: '₹23 Cr', league: 'IPL' },
  { player: 'Jos Buttler', team: 'MOR', price: '£125k', league: 'HUNDRED' },
  { player: 'Rishabh Pant', team: 'LSG', price: '₹27 Cr', league: 'IPL' },
  { player: 'Rashid Khan', team: 'TRT', price: '£125k', league: 'HUNDRED' },
  { player: 'Shreyas Iyer', team: 'PBKS', price: '₹26.75 Cr', league: 'IPL' },
  { player: 'Sunil Narine', team: 'OIN', price: '£125k', league: 'HUNDRED' },
];

const PUBLIC_ROOMS_PREVIEW = [
  { code: 'IND202', host: 'Aarav', mode: 'Mini 2027', modeId: 'MINI_2027' as AuctionModeId, league: 'IPL' as LeagueId, joined: 7, max: 10 },
  { code: 'RTM99X', host: 'Diya', mode: 'IPL 2025', modeId: 'IPL_2025' as AuctionModeId, league: 'IPL' as LeagueId, joined: 5, max: 10 },
  { code: 'UKH88B', host: 'Oliver', mode: 'The Hundred 2026', modeId: 'HUNDRED_2026' as AuctionModeId, league: 'HUNDRED' as LeagueId, joined: 4, max: 8 },
  { code: 'LEG11Z', host: 'Rohan', mode: 'Legends', modeId: 'LEGENDS' as AuctionModeId, league: 'IPL' as LeagueId, joined: 8, max: 10 },
];

export const LandingHub: React.FC<LandingHubProps> = ({
  managerName,
  onUpdateManagerName,
  selectedLeague,
  onSelectLeague,
  selectedMode,
  onSelectMode,
  selectedTeamCode,
  onSelectTeamCode,
  onStartSoloAuction,
  onOpenPreTrade,
  onCreateMultiplayerRoom,
  onJoinMultiplayerRoom,
  history,
  trophyCount,
  onViewSummaryRecord,
  onPlaySummaryTournament,
  onNavigate,
}) => {
  const [hubTab, setHubTab] = useState<'CREATE' | 'JOIN' | 'HISTORY'>('CREATE');
  const [roomKind, setRoomKind] = useState<'SOLO' | 'PRIVATE' | 'PUBLIC'>('SOLO');
  const [joinCode, setJoinCode] = useState('');
  const [joinTeam, setJoinTeam] = useState('CSK');
  const [changelogTab, setChangelogTab] = useState<'SHIPPED' | 'ROADMAP'>('SHIPPED');

  const leagueModes = useMemo(
    () => AUCTION_MODES.filter((m) => m.league === selectedLeague),
    [selectedLeague]
  );

  const activeModeConfig = getModeConfig(selectedMode);
  const franchises = useMemo(() => getFranchisesForLeague(selectedLeague), [selectedLeague]);

  const handleLeagueSwitch = (league: LeagueId) => {
    onSelectLeague(league);
    const firstMode = AUCTION_MODES.find((m) => m.league === league)!;
    onSelectMode(firstMode.id);
    const firstFranchise = getFranchisesForLeague(league)[0];
    onSelectTeamCode(firstFranchise.code);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-6 space-y-8">
      {/* Top Announcement Strip */}
      <div className="rounded-xl bg-theme-surface border border-amber-500/25 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-bold border border-amber-500/35">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            STADIUM GOLD
          </span>
          <span className="text-slate-300">
            All 174 player portraits, Championship Gold theme &amp; Post-Auction Trophy Season Matches are now live!
          </span>
        </div>
        <button
          onClick={() => onNavigate('GUIDE')}
          className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
        >
          Read Rulebook <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Hero Split + Live Signings Ticker */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Hero */}
        <div className="lg:col-span-7 bg-theme-surface border border-amber-500/25 rounded-2xl p-5 sm:p-7 flex flex-col justify-between relative overflow-hidden shadow-xl">
          <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
          <div className="space-y-4 relative">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-bold">
                <Flame className="w-3.5 h-3.5" /> 78 LIVE SIMULATIONS TODAY
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                Auction + Live Cricket Matches + Trophy Playoffs
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-black uppercase tracking-tight leading-[0.95] text-white">
              BUILD YOUR <span className="text-amber-400">CHAMPION</span> SQUAD
            </h1>

            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Draft across 7 IPL formats and The Hundred with real player portraits, smart AI GMs, and cash/swap trades — then take your Playing XI onto the pitch to play matches and win the Championship Trophy.
            </p>
          </div>

          {/* Sample Signings Marquee */}
          <div className="mt-6 pt-4 border-t border-slate-800/80 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Sample Signings Across Formats
            </div>
            <div className="overflow-hidden relative">
              <div className="flex gap-2.5 w-max animate-marquee">
                {[...SAMPLE_SIGNINGS, ...SAMPLE_SIGNINGS].map((s, idx) => (
                  <div
                    key={idx}
                    className="px-3 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-800 flex items-center gap-2 text-xs whitespace-nowrap"
                  >
                    <span className="font-bold text-emerald-400">{s.team}</span>
                    <span className="text-slate-200 font-semibold">{s.player}</span>
                    <span className="text-slate-400 font-mono tabular-nums">{s.price}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Manager Profile & Quick Launch Card */}
        <div className="lg:col-span-5 bg-[#101418] border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-black uppercase text-white">
                  WELCOME, MANAGER
                </h2>
                <p className="text-xs text-slate-400">
                  Set your GM identity to host rooms, trade, and track stats.
                </p>
              </div>
              <button
                onClick={() => onNavigate('STATS')}
                className="px-3 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-700 hover:border-emerald-500/50 text-xs font-bold text-emerald-400 flex items-center gap-1.5"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Auction Stats
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Manager Display Name
              </label>
              <input
                type="text"
                value={managerName}
                maxLength={24}
                onChange={(e) => onUpdateManagerName(e.target.value)}
                placeholder="Enter your GM name..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0E12] border border-slate-700 focus:border-emerald-500 focus:outline-none text-sm font-semibold text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-theme-elevated border border-slate-800">
                <div className="text-slate-400 text-[11px]">Auctions</div>
                <div className="text-lg font-black text-white tabular-nums mt-0.5">
                  {history.length}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-theme-elevated border border-slate-800">
                <div className="text-slate-400 text-[11px]">Trophies</div>
                <div className="text-lg font-black text-amber-400 tabular-nums mt-0.5 flex items-center gap-1">
                  <Trophy className="w-4 h-4" />
                  {trophyCount}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-theme-elevated border border-slate-800">
                <div className="text-slate-400 text-[11px]">Portraits</div>
                <div className="text-lg font-black text-sky-400 tabular-nums mt-0.5">
                  174 Stars
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={onStartSoloAuction}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-amber-500/20"
          >
            <Zap className="w-4 h-4" />
            Quick Start {activeModeConfig.name} ({selectedTeamCode})
          </button>
        </div>
      </section>

      {/* Main Auction Hub Tabs: Create / Join / History */}
      <section className="bg-theme-surface border border-amber-500/20 rounded-2xl overflow-hidden shadow-xl">
        <div className="px-4 sm:px-6 py-3 border-b border-slate-800 bg-theme-elevated flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'CREATE', label: 'Create Room', icon: <Plus className="w-3.5 h-3.5" /> },
                { id: 'JOIN', label: 'Join Room', icon: <Globe className="w-3.5 h-3.5" /> },
                { id: 'HISTORY', label: `History (${history.length})`, icon: <History className="w-3.5 h-3.5" /> },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setHubTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  hubTab === tab.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {hubTab === 'CREATE' && (
            <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => handleLeagueSwitch('IPL')}
                className={`px-3 py-1 rounded-md text-xs font-bold transition-colors ${
                  selectedLeague === 'IPL'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                IPL (10 Teams)
              </button>
              <button
                onClick={() => handleLeagueSwitch('HUNDRED')}
                className={`px-3 py-1 rounded-md text-xs font-bold transition-colors flex items-center gap-1 ${
                  selectedLeague === 'HUNDRED'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                The Hundred (8 UK)
                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500 text-slate-950 font-black">
                  NEW
                </span>
              </button>
            </div>
          )}
        </div>

        {/* CREATE TAB */}
        {hubTab === 'CREATE' && (
          <div className="p-4 sm:p-6 space-y-6">
            {/* Step 1: Select Format */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  1. Choose Auction Mode
                </h3>
                <span className="text-xs text-slate-400">
                  Cap:{' '}
                  <span className="text-emerald-400 font-bold tabular-nums">
                    {formatCurrency(activeModeConfig.salaryCap, activeModeConfig.league)}
                  </span>{' '}
                  • Max {activeModeConfig.maxSquad} Players • Max {activeModeConfig.maxOverseas} OS
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {leagueModes.map((m) => {
                  const active = m.id === selectedMode;
                  return (
                    <button
                      key={m.id}
                      onClick={() => onSelectMode(m.id)}
                      className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-2 ${
                        active
                          ? 'bg-amber-500/10 border-amber-500 shadow-lg shadow-amber-500/10'
                          : 'bg-theme-elevated border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-white">{m.name}</span>
                          <span
                            className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${
                              active
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {m.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-2">
                          {m.description}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-amber-400 tabular-nums">
                          {formatCurrency(m.salaryCap, m.league)}
                        </span>
                        <span className="text-slate-400">
                          {m.maxSquad} Sq • {m.maxOverseas} OS
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Select Franchise */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  2. Pick Your Franchise
                </h3>
                {activeModeConfig.hasRetentions && (
                  <button
                    onClick={onOpenPreTrade}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 text-xs font-bold flex items-center gap-1.5"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Pre-Auction Trade Window
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {franchises.map((f) => {
                  const selected = f.code === selectedTeamCode;
                  const retention = activeModeConfig.hasRetentions
                    ? getRetainedRoster(f.code)
                    : { roster: [], spent: 0 };
                  const startingPurse = activeModeConfig.salaryCap - retention.spent;

                  return (
                    <button
                      key={f.code}
                      onClick={() => onSelectTeamCode(f.code)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        selected
                          ? 'bg-amber-500/10 border-amber-500'
                          : 'bg-theme-elevated border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <TeamCrest code={f.code} size="sm" />
                        <div className="flex items-center gap-1.5">
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              playTeamAnthem(f.code, true, f.name);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.stopPropagation();
                                playTeamAnthem(f.code, true, f.name);
                              }
                            }}
                            title={`Play ${getTeamAnthemInfo(f.code, f.name).title}`}
                            className="p-1 rounded-md bg-slate-900 border border-slate-700 hover:border-amber-400 text-amber-400"
                          >
                            <Music className="w-3 h-3" />
                          </span>
                          {selected && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
                        </div>
                      </div>
                      <div className="text-xs font-bold text-white truncate">{f.name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                        {formatCurrency(startingPurse, f.league)}
                        {retention.roster.length > 0 && ` • ${retention.roster.length} ret`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Room Type & Launch */}
            <div className="pt-4 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    {
                      id: 'SOLO',
                      label: 'Solo vs AI Bots',
                      desc: '100% Offline • Fast Forward',
                      icon: <Bot className="w-4 h-4" />,
                    },
                    {
                      id: 'PRIVATE',
                      label: 'Private Room',
                      desc: '6-Char Code • WebRTC Sync',
                      icon: <Lock className="w-4 h-4" />,
                    },
                    {
                      id: 'PUBLIC',
                      label: 'Public Room',
                      desc: 'Open Lobby • Live Sync',
                      icon: <Users className="w-4 h-4" />,
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setRoomKind(opt.id)}
                    className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                      roomKind === opt.id
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-theme-elevated border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <span className={roomKind === opt.id ? 'text-amber-400' : 'text-slate-500'}>
                      {opt.icon}
                    </span>
                    <div>
                      <div className="text-xs font-bold leading-none">{opt.label}</div>
                      <div className="text-[10px] text-slate-400 mt-1">{opt.desc}</div>
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  if (roomKind === 'SOLO') onStartSoloAuction();
                  else onCreateMultiplayerRoom(roomKind === 'PUBLIC');
                }}
                className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                {roomKind === 'SOLO'
                  ? 'Launch Solo Auction'
                  : roomKind === 'PUBLIC'
                  ? 'Create Public Room'
                  : 'Create Private Room'}
              </button>
            </div>
          </div>
        )}

        {/* JOIN TAB */}
        {hubTab === 'JOIN' && (
          <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-[#0B0E12] border border-slate-800 rounded-xl p-4 space-y-4">
              <h3 className="text-sm font-bold text-white">Join by 6-Character Room Code</h3>
              <p className="text-xs text-slate-400">
                Enter a host&apos;s room code to connect via live WebRTC / local tab sync and claim a franchise seat.
              </p>
              <div className="space-y-3">
                <input
                  type="text"
                  value={joinCode}
                  maxLength={6}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g. K7P9QX"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101418] border border-slate-700 focus:border-emerald-500 focus:outline-none text-sm font-mono font-bold tracking-widest uppercase text-white"
                />
                <select
                  value={joinTeam}
                  onChange={(e) => setJoinTeam(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#101418] border border-slate-700 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
                >
                  {franchises.map((f) => (
                    <option key={f.code} value={f.code}>
                      Claim {f.code} — {f.name}
                    </option>
                  ))}
                </select>
                <button
                  disabled={joinCode.trim().length < 4}
                  onClick={() => onJoinMultiplayerRoom(joinCode.trim(), joinTeam)}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs"
                >
                  Join Room
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Active Public Rooms</h3>
                <span className="text-[11px] text-emerald-400 font-semibold">
                  Instant Bot-Backed Lobbies
                </span>
              </div>
              <div className="space-y-2">
                {PUBLIC_ROOMS_PREVIEW.map((room) => (
                  <div
                    key={room.code}
                    className="p-3.5 rounded-xl bg-[#0B0E12] border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-emerald-400">
                          {room.code}
                        </span>
                        <span className="text-xs font-bold text-white">{room.mode}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          Host: {room.host}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        {room.joined}/{room.max} Managers Joined • {room.league}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onSelectLeague(room.league);
                        onSelectMode(room.modeId);
                        onJoinMultiplayerRoom(room.code, getFranchisesForLeague(room.league)[0].code);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 text-xs font-bold transition-colors"
                    >
                      Enter Lobby
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* HISTORY TAB */}
        {hubTab === 'HISTORY' && (
          <div className="p-4 sm:p-6">
            {history.length === 0 ? (
              <div className="text-center py-10 space-y-2">
                <Clock className="w-8 h-8 text-slate-600 mx-auto" />
                <div className="text-sm font-bold text-slate-300">No Completed Auctions Yet</div>
                <p className="text-xs text-slate-500">
                  Finish an auction (or use Fast Forward) to save full squad ratings and top signings here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {history.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-4 rounded-xl bg-[#0B0E12] border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <TeamCrest code={rec.userTeamCode} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          {rec.modeName} • Room {rec.roomCode}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Scout Winner: <span className="text-emerald-400 font-bold">{rec.winnerTeamCode}</span> ({rec.winnerScore}/100) • {formatTimeAgo(rec.completedAt)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => onPlaySummaryTournament(rec)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1"
                      >
                        <Trophy className="w-3 h-3" />
                        Play Season
                      </button>
                      <button
                        onClick={() => onViewSummaryRecord(rec)}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-500 text-xs font-bold text-white"
                      >
                        Summary
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Solo Mini Games Preview + Changelog */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-emerald-400" />
              <h3 className="font-display text-xl font-black uppercase text-white">
                Solo Mini Games
              </h3>
            </div>
            <button
              onClick={() => onNavigate('MINI_GAMES')}
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
            >
              All Games <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { title: 'Cricket Grid', desc: '3×3 puzzle matching IPL franchises, nationalities & stats in 9 guesses.' },
              { title: 'Higher or Lower', desc: '10-second streak challenge comparing IPL runs, sixes, or wickets.' },
              { title: 'Career Path', desc: 'Identify a cricketer from their IPL franchise journey & clues.' },
              { title: 'Odd One Out', desc: '4 players, 1 franchise — spot who never played for that team.' },
            ].map((g) => (
              <button
                key={g.title}
                onClick={() => onNavigate('MINI_GAMES')}
                className="text-left p-3.5 rounded-xl bg-[#0B0E12] border border-slate-800 hover:border-emerald-500/50 transition-colors"
              >
                <div className="text-sm font-bold text-white">{g.title}</div>
                <p className="text-[11px] text-slate-400 mt-1">{g.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Community Updates / Changelog */}
        <div className="lg:col-span-5 bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <h3 className="font-display text-xl font-black uppercase text-white">
                Updates
              </h3>
            </div>
            <div className="flex gap-1 text-[11px] font-bold">
              <button
                onClick={() => setChangelogTab('SHIPPED')}
                className={`px-2.5 py-1 rounded-md ${
                  changelogTab === 'SHIPPED'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'text-slate-400'
                }`}
              >
                SHIPPED 4
              </button>
              <button
                onClick={() => setChangelogTab('ROADMAP')}
                className={`px-2.5 py-1 rounded-md ${
                  changelogTab === 'ROADMAP'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'text-slate-400'
                }`}
              >
                UPCOMING
              </button>
            </div>
          </div>

          {changelogTab === 'SHIPPED' ? (
            <ul className="space-y-2 text-xs">
              <li className="p-2.5 rounded-lg bg-[#0B0E12] border border-slate-800">
                <span className="font-bold text-emerald-400">Player Trading:</span> Pre- &amp; post-auction Cash and Swap deals with live cap validation.
              </li>
              <li className="p-2.5 rounded-lg bg-[#0B0E12] border border-slate-800">
                <span className="font-bold text-emerald-400">AI Scout Ratings:</span> 0–100 squad grading across batting, pace, spin &amp; Playing XI builder.
              </li>
              <li className="p-2.5 rounded-lg bg-[#0B0E12] border border-slate-800">
                <span className="font-bold text-emerald-400">The Hundred &amp; Mini 2027:</span> Retained cores, £ UK league &amp; RTM cards.
              </li>
              <li className="p-2.5 rounded-lg bg-[#0B0E12] border border-slate-800">
                <span className="font-bold text-emerald-400">Shareable PNG Cards:</span> Export signing cards &amp; full squad posters with one click.
              </li>
            </ul>
          ) : (
            <div className="p-3 rounded-lg bg-[#0B0E12] border border-slate-800 text-xs text-slate-300 space-y-2">
              <div className="flex items-center gap-2 font-bold text-white">
                <Trophy className="w-4 h-4 text-amber-400" />
                Live Match Simulator &amp; Season Playoffs
              </div>
              <p className="text-slate-400">
                Simulate a full 14-match league table using the Playing XI squads drafted in your auction rooms.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
