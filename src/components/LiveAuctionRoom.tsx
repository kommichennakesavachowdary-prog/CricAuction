import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FastForward,
  Flag,
  Gavel,
  Hand,
  Layers,
  Mic,
  Music,
  Pause,
  Play,
  Shield,
  SlidersHorizontal,
  Sparkles,
  UserMinus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  ActivityEntry,
  AuctionModeConfig,
  Player,
  PlayerRole,
  RoomSettings,
  TeamState,
  VoiceSettings,
} from '../types';
import { formatCurrency, getBidIncrement } from '../utils/currency';
import {
  canTeamBid,
  evaluateSquad,
  getOverseasCount,
  pickAiBidder,
  simulateRemainingAuction,
} from '../engine/aiEngine';
import {
  formatSpeechCurrency,
  getTeamAnthemInfo,
  playTeamAnthem,
  playTone,
  speakAuctioneer,
  stopAuctioneerSpeech,
} from '../engine/audio';
import { exportSoldCardPNG } from '../utils/cardExport';
import { RoomSyncClient, SyncMessage } from '../engine/multiplayer';
import { TeamCrest } from './TeamCrest';
import { PlayerAvatar } from './PlayerAvatar';
import { RosterModal, SoldPlayerItem } from './RosterModal';

interface LiveAuctionRoomProps {
  roomCode: string;
  isMultiplayer: boolean;
  isHost: boolean;
  mode: AuctionModeConfig;
  initialTeams: TeamState[];
  initialQueue: Player[];
  userTeamCode: string;
  managerName: string;
  voiceSettings: VoiceSettings;
  roomSettings: RoomSettings;
  onOpenSettings: () => void;
  onOpenTrade: (currentTeams: TeamState[]) => void;
  onExitToHub: () => void;
  onFinishAuction: (finalTeams: TeamState[], soldItems: SoldPlayerItem[]) => void;
  externalTeamsOverride?: TeamState[] | null;
}

export const LiveAuctionRoom: React.FC<LiveAuctionRoomProps> = ({
  roomCode,
  isMultiplayer,
  isHost,
  mode,
  initialTeams,
  initialQueue,
  userTeamCode,
  managerName,
  voiceSettings,
  roomSettings,
  onOpenSettings,
  onOpenTrade,
  onExitToHub,
  onFinishAuction,
  externalTeamsOverride,
}) => {
  const [teams, setTeams] = useState<TeamState[]>(initialTeams);
  const [queue, setQueue] = useState<Player[]>(initialQueue);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentBid, setCurrentBid] = useState<number>(initialQueue[0]?.basePrice ?? 0);
  const [highestBidder, setHighestBidder] = useState<string | null>(null);
  const [timer, setTimer] = useState<number>(roomSettings.timerSeconds);
  const [isPaused, setIsPaused] = useState(false);
  const [soldItems, setSoldItems] = useState<SoldPlayerItem[]>([]);
  const [unsoldPlayers, setUnsoldPlayers] = useState<Player[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([
    {
      id: 'init-1',
      type: 'SYSTEM',
      message: `${mode.name} room ${roomCode} is live!`,
      timestamp: Date.now(),
    },
  ]);

  // UI state
  const [mobileTab, setMobileTab] = useState<'STAGE' | 'TEAMS' | 'FEED'>('STAGE');
  const [expandedTeam, setExpandedTeam] = useState<string | null>(userTeamCode);
  const [showRosterModal, setShowRosterModal] = useState(false);
  const [showFastForwardConfirm, setShowFastForwardConfirm] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>(isMultiplayer ? 'Connecting...' : 'Offline Solo');
  const [auctioneerLine, setAuctioneerLine] = useState<string>('Welcome to the Auction Floor!');
  const [nowPlayingAnthem, setNowPlayingAnthem] = useState<{
    teamCode: string;
    teamName: string;
    title: string;
  } | null>(null);
  const [rtmPrompt, setRtmPrompt] = useState<{
    player: Player;
    winnerCode: string;
    price: number;
    rtmTeamCode: string;
  } | null>(null);

  const syncRef = useRef<RoomSyncClient | null>(null);
  const teamsRef = useRef(teams);
  teamsRef.current = teams;

  // Apply external trade updates if parent edited teams via TradeModal
  useEffect(() => {
    if (externalTeamsOverride) {
      setTeams(externalTeamsOverride);
    }
  }, [externalTeamsOverride]);

  const currentPlayer = queue[currentIndex] ?? null;
  const userTeam = teams.find((t) => t.code === userTeamCode) ?? teams[0];

  // Clean up speech & timers on unmount
  useEffect(() => {
    return () => {
      stopAuctioneerSpeech();
    };
  }, []);

  // Announce new player when index changes
  useEffect(() => {
    if (!currentPlayer) return;
    const line = `Lot ${currentIndex + 1}: ${currentPlayer.name} (${currentPlayer.role}, ${currentPlayer.country}) — Base ${formatCurrency(
      currentPlayer.basePrice,
      mode.league
    )}`;
    setAuctioneerLine(line);
    speakAuctioneer(
      `Lot ${currentIndex + 1}: ${currentPlayer.name}, ${currentPlayer.role} from ${currentPlayer.country}. Base price ${formatSpeechCurrency(
        currentPlayer.basePrice,
        mode.league
      )}.`,
      voiceSettings,
      'HIGH'
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  // Sync client setup for multiplayer rooms
  useEffect(() => {
    if (!isMultiplayer) return;
    const client = new RoomSyncClient(
      roomCode,
      isHost,
      (msg: SyncMessage) => {
        if (msg.type === 'STATE_SYNC' && !isHost) {
          const s = msg.payload as {
            teams: TeamState[];
            currentIndex: number;
            currentBid: number;
            highestBidder: string | null;
            timer: number;
            isPaused: boolean;
            activity: ActivityEntry[];
          };
          setTeams(s.teams);
          setCurrentIndex(s.currentIndex);
          setCurrentBid(s.currentBid);
          setHighestBidder(s.highestBidder);
          setTimer(s.timer);
          setIsPaused(s.isPaused);
          setActivity(s.activity);
        } else if (msg.type === 'JOIN_REQUEST' && isHost) {
          setTeams((prev) =>
            prev.map((t) =>
              t.code === msg.teamCode
                ? { ...t, isHuman: true, managerName: msg.managerName, peerId: msg.senderId }
                : t
            )
          );
          setActivity((prev) => [
            {
              id: `join-${Date.now()}`,
              type: 'SYSTEM',
              message: `${msg.managerName} claimed ${msg.teamCode}!`,
              timestamp: Date.now(),
            },
            ...prev.slice(0, 49),
          ]);
        } else if (msg.type === 'BID' && isHost) {
          handlePlaceBid(msg.teamCode, msg.amount, msg.managerName);
        } else if (msg.type === 'PASS' && isHost) {
          handlePassTeam(msg.teamCode);
        } else if (msg.type === 'KICK' && msg.teamCode === userTeamCode && !isHost) {
          onExitToHub();
        }
      },
      (status) => setSyncStatus(status)
    );
    syncRef.current = client;

    if (!isHost) {
      client.send({
        type: 'JOIN_REQUEST',
        managerName,
        teamCode: userTeamCode,
        senderId: `${userTeamCode}-${Date.now()}`,
      });
    }

    return () => {
      client.destroy();
      syncRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, isMultiplayer, isHost]);

  // Host broadcasts state snapshot to connected peers
  useEffect(() => {
    if (!isMultiplayer || !isHost || !syncRef.current) return;
    syncRef.current.send({
      type: 'STATE_SYNC',
      payload: {
        teams,
        currentIndex,
        currentBid,
        highestBidder,
        timer,
        isPaused,
        activity: activity.slice(0, 20),
      },
    });
  }, [teams, currentIndex, currentBid, highestBidder, timer, isPaused, activity, isMultiplayer, isHost]);

  const advanceToNextPlayer = (
    nextTeams: TeamState[],
    nextSold: SoldPlayerItem[],
    nextUnsold: Player[]
  ) => {
    const nextIdx = currentIndex + 1;
    if (nextIdx >= queue.length) {
      onFinishAuction(nextTeams, nextSold);
      return;
    }
    setCurrentIndex(nextIdx);
    setHighestBidder(null);
    setCurrentBid(queue[nextIdx].basePrice);
    setTimer(roomSettings.timerSeconds);
    setTeams(nextTeams.map((t) => ({ ...t, passedCurrent: false })));
    setSoldItems(nextSold);
    setUnsoldPlayers(nextUnsold);
  };

  const finalizeSale = (
    player: Player,
    winnerCode: string,
    finalPrice: number,
    via: 'AUCTION' | 'RTM'
  ) => {
    const winnerTeam = teamsRef.current.find((t) => t.code === winnerCode);
    if (!winnerTeam) return;

    const updatedTeams = teamsRef.current.map((t) => {
      if (t.code !== winnerCode) return t;
      return {
        ...t,
        purse: t.purse - finalPrice,
        rtmRemaining: via === 'RTM' ? Math.max(0, t.rtmRemaining - 1) : t.rtmRemaining,
        roster: [
          ...t.roster,
          {
            ...player,
            soldPrice: finalPrice,
            acquiredVia: via,
          },
        ],
      };
    });

    const newSoldItem: SoldPlayerItem = {
      player,
      teamCode: winnerCode,
      price: finalPrice,
      via,
    };

    const nextSold = [newSoldItem, ...soldItems];
    const anthem = getTeamAnthemInfo(winnerCode, winnerTeam.name);

    playTone('GAVEL', voiceSettings.soundEnabled);
    playTeamAnthem(winnerCode, voiceSettings.soundEnabled, winnerTeam.name);
    setNowPlayingAnthem({
      teamCode: winnerCode,
      teamName: winnerTeam.name,
      title: anthem.title,
    });
    setAuctioneerLine(
      `SOLD! ${player.name} to ${winnerTeam.name} for ${formatCurrency(finalPrice, mode.league)}! ♪ ${anthem.title}`
    );
    speakAuctioneer(
      `Sold! ${player.name} goes to ${winnerTeam.name} for ${formatSpeechCurrency(
        finalPrice,
        mode.league
      )}! ${anthem.chant}`,
      voiceSettings,
      'HIGH'
    );

    setActivity((prev) => [
      {
        id: `sold-${player.id}-${Date.now()}`,
        type: via === 'RTM' ? 'RTM' : 'SOLD',
        player,
        teamCode: winnerCode,
        managerName: winnerTeam.managerName,
        amount: finalPrice,
        acquiredVia: via,
        message: `${player.name} ${via === 'RTM' ? 'RTM matched' : 'sold'} to ${winnerCode} for ${formatCurrency(
          finalPrice,
          mode.league
        )}`,
        timestamp: Date.now(),
      },
      ...prev.slice(0, 60),
    ]);

    advanceToNextPlayer(updatedTeams, nextSold, unsoldPlayers);
  };

  const resolveHammer = () => {
    if (!currentPlayer) return;

    if (!highestBidder) {
      playTone('UNSOLD', voiceSettings.soundEnabled);
      setAuctioneerLine(`Passed in — ${currentPlayer.name} goes UNSOLD.`);
      speakAuctioneer(`${currentPlayer.name} goes unsold.`, voiceSettings, 'HIGH');
      const nextUnsold = [...unsoldPlayers, currentPlayer];
      setActivity((prev) => [
        {
          id: `unsold-${currentPlayer.id}-${Date.now()}`,
          type: 'UNSOLD',
          player: currentPlayer,
          message: `${currentPlayer.name} went UNSOLD`,
          timestamp: Date.now(),
        },
        ...prev.slice(0, 60),
      ]);
      advanceToNextPlayer(teamsRef.current, soldItems, nextUnsold);
      return;
    }

    // Check RTM eligibility
    if (
      mode.rtmEnabled &&
      currentPlayer.previousTeam &&
      currentPlayer.previousTeam !== highestBidder
    ) {
      const rtmTeam = teamsRef.current.find((t) => t.code === currentPlayer.previousTeam);
      if (
        rtmTeam &&
        rtmTeam.rtmRemaining > 0 &&
        canTeamBid(rtmTeam, currentPlayer, currentBid, mode).ok
      ) {
        if (rtmTeam.code === userTeamCode) {
          setRtmPrompt({
            player: currentPlayer,
            winnerCode: highestBidder,
            price: currentBid,
            rtmTeamCode: rtmTeam.code,
          });
          return;
        }
        // AI uses RTM occasionally for high-rated former players
        if (!rtmTeam.isHuman && currentPlayer.rating >= 90 && Math.random() < 0.55) {
          finalizeSale(currentPlayer, rtmTeam.code, currentBid, 'RTM');
          return;
        }
      }
    }

    finalizeSale(currentPlayer, highestBidder, currentBid, 'AUCTION');
  };

  const handlePlaceBid = (teamCode: string, explicitAmount?: number, bidderName?: string) => {
    if (!currentPlayer || isPaused || rtmPrompt) return;
    const team = teamsRef.current.find((t) => t.code === teamCode);
    if (!team || highestBidder === teamCode) return;

    const amount =
      explicitAmount ??
      (highestBidder === null
        ? currentPlayer.basePrice
        : currentBid + getBidIncrement(currentBid, mode.league));

    const check = canTeamBid(team, currentPlayer, amount, mode);
    if (!check.ok) return;

    playTone('BID', voiceSettings.soundEnabled);
    setCurrentBid(amount);
    setHighestBidder(teamCode);
    setTimer(roomSettings.timerSeconds);
    setAuctioneerLine(
      `${team.name} bid ${formatCurrency(amount, mode.league)} for ${currentPlayer.name}!`
    );
    speakAuctioneer(
      `${team.name} at ${formatSpeechCurrency(amount, mode.league)}!`,
      voiceSettings,
      'NORMAL'
    );
    setTeams((prev) => prev.map((t) => (t.code === teamCode ? { ...t, passedCurrent: false } : t)));
    setActivity((prev) => [
      {
        id: `bid-${Date.now()}-${Math.random()}`,
        type: 'BID',
        teamCode,
        managerName: bidderName ?? team.managerName,
        amount,
        message: `${teamCode} bids ${formatCurrency(amount, mode.league)} for ${currentPlayer.name}`,
        timestamp: Date.now(),
      },
      ...prev.slice(0, 60),
    ]);
  };

  const handlePassTeam = (teamCode: string) => {
    if (!currentPlayer || isPaused || rtmPrompt) return;
    setTeams((prev) => prev.map((t) => (t.code === teamCode ? { ...t, passedCurrent: true } : t)));

    // In Solo mode, pressing PASS resolves the current player with remaining AI bids right away
    if (!isMultiplayer && teamCode === userTeamCode) {
      const sim = simulateRemainingAuction(
        teamsRef.current.map((t) => (t.code === userTeamCode ? { ...t, passedCurrent: true } : t)),
        [currentPlayer],
        mode
      );
      if (sim.soldPlayers.length > 0 && highestBidder === null) {
        const s = sim.soldPlayers[0];
        finalizeSale(currentPlayer, s.teamCode, s.price, 'AUCTION');
      } else {
        resolveHammer();
      }
    }
  };

  // Countdown tick (Host or Solo only)
  useEffect(() => {
    if ((!isHost && isMultiplayer) || isPaused || !currentPlayer || rtmPrompt) return;
    const id = window.setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          resolveHammer();
          return 0;
        }
        if (prev <= 4) playTone('TICK', voiceSettings.soundEnabled);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, highestBidder, isPaused, rtmPrompt, isHost, isMultiplayer, roomSettings.timerSeconds]);

  // AI bidding pacing (1.2s - 2.6s hesitation)
  useEffect(() => {
    if ((!isHost && isMultiplayer) || isPaused || !currentPlayer || rtmPrompt) return;
    const delay = 1100 + Math.floor(Math.random() * 1400);
    const timeout = window.setTimeout(() => {
      const pick = pickAiBidder(teamsRef.current, currentPlayer, currentBid, highestBidder, mode);
      if (pick) {
        handlePlaceBid(pick.teamCode, pick.nextBid);
      }
    }, delay);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, currentBid, highestBidder, isPaused, rtmPrompt, isHost, isMultiplayer]);

  // Countdown tension voice calls ("Going once!", "Going twice!", "Final call!")
  useEffect(() => {
    if (isPaused || !currentPlayer || rtmPrompt || !highestBidder) return;
    if (timer === 3) {
      setAuctioneerLine(`Going once at ${formatCurrency(currentBid, mode.league)} (${highestBidder})!`);
      speakAuctioneer('Going once!', voiceSettings, 'NORMAL');
    } else if (timer === 2) {
      setAuctioneerLine(`Going twice at ${formatCurrency(currentBid, mode.league)} to ${highestBidder}!`);
      speakAuctioneer('Going twice!', voiceSettings, 'NORMAL');
    } else if (timer === 1) {
      setAuctioneerLine(`Final call for ${currentPlayer.name} — gavel ready!`);
      speakAuctioneer('Final call!', voiceSettings, 'NORMAL');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer, highestBidder, isPaused, rtmPrompt]);

  const handleFastForward = () => {
    setShowFastForwardConfirm(false);
    const remaining = queue.slice(currentIndex);
    const result = simulateRemainingAuction(teams, remaining, mode);
    const allSold: SoldPlayerItem[] = [
      ...result.soldPlayers.map((s) => ({ ...s, via: 'AUCTION' as const })),
      ...soldItems,
    ];
    onFinishAuction(result.teams, allSold);
  };

  const nextBidAmount = currentPlayer
    ? highestBidder === null
      ? currentPlayer.basePrice
      : currentBid + getBidIncrement(currentBid, mode.league)
    : 0;

  const userBidCheck = currentPlayer
    ? canTeamBid(userTeam, currentPlayer, nextBidAmount, mode)
    : { ok: false, reason: '' };

  const humanCount = teams.filter((t) => t.isHuman).length;
  const timerPct = Math.round((timer / roomSettings.timerSeconds) * 100);

  const groupedByRole = (team: TeamState) => {
    const roles: PlayerRole[] = ['Batsman', 'Wicket-Keeper', 'All-Rounder', 'Bowler'];
    return roles.map((role) => ({
      role,
      players: team.roster.filter((p) => p.role === role),
    }));
  };

  if (!currentPlayer) {
    return null;
  }

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 space-y-4">
      {/* Top Room Control Bar */}
      <div className="bg-theme-surface border border-amber-500/20 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onExitToHub}
            className="px-2.5 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-800 hover:border-slate-700 text-xs font-bold text-slate-300 hover:text-white flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Hub
          </button>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-800">
            <span className="text-[10px] font-bold uppercase text-slate-400">Room</span>
            <span className="font-mono text-xs font-black text-emerald-400">{roomCode}</span>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(roomCode).catch(() => {});
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 1800);
              }}
              className="text-slate-400 hover:text-white"
              title="Copy Room ID"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            onClick={() => setShowParticipants(true)}
            className="px-2.5 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-800 hover:border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {humanCount}/{teams.length} Human
            </span>
          </button>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-400">
            {mode.name} • {syncStatus}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onOpenTrade(teams)}
            className="px-3 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-700 hover:border-emerald-500/50 text-xs font-bold text-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-400" />
            Trade
          </button>

          {!isMultiplayer && (
            <button
              onClick={() => setShowFastForwardConfirm(true)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 text-xs font-bold text-amber-300 flex items-center gap-1.5"
            >
              <FastForward className="w-3.5 h-3.5" />
              Fast Forward
            </button>
          )}

          {(isHost || !isMultiplayer) && (
            <button
              onClick={() => setIsPaused((p) => !p)}
              className="px-3 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-700 hover:border-slate-600 text-xs font-bold text-white flex items-center gap-1.5"
            >
              {isPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
              {isPaused ? 'Resume' : 'Pause'}
            </button>
          )}

          <button
            onClick={() => onFinishAuction(teams, soldItems)}
            className="px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 hover:bg-rose-500/25 text-xs font-bold text-rose-300 flex items-center gap-1.5"
          >
            <Flag className="w-3.5 h-3.5" />
            End
          </button>

          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-[#0B0E12] border border-slate-800 text-slate-300 hover:text-white"
            title="Room & Voice Settings"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Tab Switcher (< 1024px) so Player Stage stays above the fold */}
      <div className="grid grid-cols-3 gap-1.5 lg:hidden bg-[#101418] p-1 rounded-xl border border-slate-800">
        {(
          [
            { id: 'STAGE', label: 'Auction Stage' },
            { id: 'TEAMS', label: `Teams (${teams.length})` },
            { id: 'FEED', label: 'Live Feed' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setMobileTab(t.id)}
            className={`py-2 rounded-lg text-xs font-bold transition-colors ${
              mobileTab === t.id
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Main 3-Column Broadcast Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: Auction Teams */}
        <aside
          className={`lg:col-span-3 bg-[#101418] border border-slate-800 rounded-2xl p-3 space-y-2 max-h-[calc(100vh-190px)] overflow-y-auto ${
            mobileTab === 'TEAMS' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="px-1.5 py-1 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Franchise Purses
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">
              Min {mode.minSquad} • Max {mode.maxSquad}
            </span>
          </div>

          {teams.map((t) => {
            const isExpanded = expandedTeam === t.code;
            const isUser = t.code === userTeamCode;
            const isLeader = highestBidder === t.code;
            const osCount = getOverseasCount(t.roster);
            const scout = evaluateSquad(t, mode);

            return (
              <div
                key={t.code}
                className={`rounded-xl border transition-colors ${
                  isLeader
                    ? 'bg-emerald-500/10 border-emerald-500/60'
                    : isUser
                    ? 'bg-[#151B23] border-slate-700'
                    : 'bg-[#0B0E12] border-slate-800/90'
                }`}
              >
                <button
                  onClick={() => setExpandedTeam(isExpanded ? null : t.code)}
                  className="w-full p-2.5 flex items-center justify-between gap-2 text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <TeamCrest code={t.code} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">{t.code}</span>
                        {isUser && (
                          <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-500 text-slate-950 font-black">
                            YOU
                          </span>
                        )}
                        {!t.isHuman && (
                          <span className="text-[9px] text-slate-500 font-semibold truncate">
                            • {t.managerName}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        Sq {t.roster.length}/{mode.maxSquad} • OS {osCount}/{mode.maxOverseas}
                        {mode.rtmEnabled && ` • ${t.rtmRemaining} RTM`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-black text-emerald-400 tabular-nums">
                        {formatCurrency(t.purse, mode.league)}
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        OVR {scout.overall}
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>Spent: {formatCurrency(t.initialPurse - t.purse, mode.league)}</span>
                      <button
                        onClick={() => playTeamAnthem(t.code, true, t.name)}
                        className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold flex items-center gap-1 hover:bg-amber-500/25"
                        title={`Play ${t.name} Anthem`}
                      >
                        <Volume2 className="w-3 h-3" /> Song
                      </button>
                      <span className="text-amber-400 font-bold">Scout: {scout.overall}/100</span>
                    </div>
                    {t.roster.length === 0 ? (
                      <div className="text-[11px] text-slate-500 py-2 text-center">
                        No signings yet
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {groupedByRole(t)
                          .filter((g) => g.players.length > 0)
                          .map((g) => (
                            <div key={g.role}>
                              <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                                {g.role} ({g.players.length})
                              </div>
                              {g.players.map((p) => (
                                <div
                                  key={p.id}
                                  className="flex items-center justify-between text-[11px] py-0.5"
                                >
                                  <span className="text-slate-200 truncate pr-2">
                                    {p.name}
                                    {p.isOverseas ? ' (OS)' : ''}
                                  </span>
                                  <span className="text-emerald-400 font-mono text-[10px] shrink-0">
                                    {formatCurrency(p.soldPrice, mode.league)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </aside>

        {/* CENTER: Player Stage & Bidding Controls */}
        <section
          className={`lg:col-span-6 space-y-4 ${
            mobileTab === 'STAGE' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="bg-theme-surface border border-amber-500/25 rounded-2xl p-5 sm:p-6 relative overflow-hidden shadow-xl">
            {/* Top Bar on Stage */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px] font-black uppercase tracking-wider">
                  SET: {currentPlayer.set}
                </span>
                <span className="text-xs text-slate-400 font-semibold">
                  Lot {currentIndex + 1} of {queue.length}
                </span>
              </div>

              <button
                onClick={() => setShowRosterModal(true)}
                className="px-3 py-1.5 rounded-lg bg-theme-elevated border border-slate-700 hover:border-amber-500/50 text-xs font-bold text-slate-200 flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                Roster &amp; Pool
              </button>
            </div>

            {/* Live Auctioneer Voice Callout & Team Anthem Bar */}
            <div className="mt-3 px-3.5 py-2 rounded-xl bg-theme-elevated border border-amber-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Mic className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
                <span className="text-amber-200 font-semibold truncate">{auctioneerLine}</span>
              </div>
              {nowPlayingAnthem && (
                <button
                  onClick={() =>
                    playTeamAnthem(nowPlayingAnthem.teamCode, true, nowPlayingAnthem.teamName)
                  }
                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-black flex items-center gap-1.5 shrink-0 hover:bg-amber-500/25"
                  title="Replay winning franchise anthem"
                >
                  <Music className="w-3 h-3" />
                  {nowPlayingAnthem.teamCode}: {nowPlayingAnthem.title}
                </button>
              )}
            </div>

            {/* Player Spotlight */}
            <div className="py-5 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <PlayerAvatar
                    id={currentPlayer.id}
                    name={currentPlayer.name}
                    countryCode={currentPlayer.countryCode}
                    size="xl"
                  />
                  <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shadow whitespace-nowrap">
                    OVR {currentPlayer.rating}
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                      {currentPlayer.role}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {currentPlayer.country}
                    </span>
                    {currentPlayer.isOverseas && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
                        OVERSEAS
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-3xl sm:text-4xl font-black uppercase text-white leading-tight">
                    {currentPlayer.name}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">{currentPlayer.note}</p>
                </div>
              </div>

              {/* Circular Timer */}
              <div className="flex flex-col items-center shrink-0">
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      stroke="#1E293B"
                      strokeWidth="6"
                      fill="none"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      stroke={timer <= 3 ? '#F43F5E' : '#F59E0B'}
                      strokeWidth="6"
                      strokeLinecap="round"
                      fill="none"
                      strokeDasharray={213.6}
                      strokeDashoffset={213.6 * (1 - timerPct / 100)}
                      className="transition-all duration-300"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <div
                      className={`font-mono text-2xl font-black tabular-nums leading-none ${
                        timer <= 3 ? 'text-rose-400' : 'text-white'
                      }`}
                    >
                      {timer}
                    </div>
                    <div className="text-[9px] uppercase font-bold text-slate-400">SEC</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats Strip */}
            <div className="grid grid-cols-5 gap-2 py-3 px-3 rounded-xl bg-[#0B0E12] border border-slate-800 text-center">
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">Matches</div>
                <div className="text-sm font-black text-white tabular-nums">
                  {currentPlayer.stats.matches}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">Runs</div>
                <div className="text-sm font-black text-white tabular-nums">
                  {currentPlayer.stats.runs}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">Avg</div>
                <div className="text-sm font-black text-white tabular-nums">
                  {currentPlayer.stats.avg || '-'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">SR</div>
                <div className="text-sm font-black text-white tabular-nums">
                  {currentPlayer.stats.sr || '-'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">Wkts</div>
                <div className="text-sm font-black text-white tabular-nums">
                  {currentPlayer.stats.wickets}
                </div>
              </div>
            </div>

            {/* Current Bid & Leading Paddle */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-theme-elevated border border-slate-800">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {highestBidder ? 'Current Highest Bid' : 'Opening Base Price'}
                </div>
                <div className="font-display text-4xl font-black text-amber-400 tabular-nums mt-1">
                  {formatCurrency(currentBid, mode.league)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Base: {formatCurrency(currentPlayer.basePrice, mode.league)}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#0B0E12] border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Holding Paddle
                  </div>
                  {highestBidder ? (
                    <div className="flex items-center gap-2 mt-1.5">
                      <TeamCrest code={highestBidder} size="sm" />
                      <div>
                        <div className="text-sm font-black text-white">
                          {teams.find((t) => t.code === highestBidder)?.name}
                        </div>
                        <div className="text-[11px] text-emerald-400 font-semibold">
                          {highestBidder === userTeamCode ? 'You lead the bid!' : 'AI / Rival Leading'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm font-bold text-slate-400 mt-2">
                      Awaiting Opening Bid
                    </div>
                  )}
                </div>
                <Hand className={`w-6 h-6 ${highestBidder ? 'text-emerald-400' : 'text-slate-700'}`} />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
              <button
                disabled={isPaused || Boolean(rtmPrompt) || highestBidder === userTeamCode}
                onClick={() => {
                  if (isMultiplayer && !isHost) {
                    syncRef.current?.send({
                      type: 'PASS',
                      teamCode: userTeamCode,
                      managerName,
                    });
                  } else {
                    handlePassTeam(userTeamCode);
                  }
                }}
                className="sm:col-span-4 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-black uppercase tracking-wider text-slate-200 transition-colors"
              >
                Pass
              </button>

              <button
                disabled={
                  isPaused ||
                  Boolean(rtmPrompt) ||
                  highestBidder === userTeamCode ||
                  !userBidCheck.ok
                }
                onClick={() => {
                  if (isMultiplayer && !isHost) {
                    syncRef.current?.send({
                      type: 'BID',
                      teamCode: userTeamCode,
                      managerName,
                      amount: nextBidAmount,
                    });
                  } else {
                    handlePlaceBid(userTeamCode, nextBidAmount, managerName);
                  }
                }}
                className="sm:col-span-8 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-black text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-all"
              >
                <Gavel className="w-4 h-4" />
                {highestBidder === userTeamCode
                  ? 'You Hold Highest Bid'
                  : !userBidCheck.ok
                  ? userBidCheck.reason
                  : `Place Bid: ${formatCurrency(nextBidAmount, mode.league)}`}
              </button>
            </div>

            {/* RTM Prompt Banner */}
            {rtmPrompt && (
              <div className="mt-4 p-4 rounded-xl bg-amber-500/15 border border-amber-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  <div className="font-black text-amber-300 flex items-center gap-1.5">
                    <Shield className="w-4 h-4" />
                    RIGHT TO MATCH (RTM) AVAILABLE!
                  </div>
                  <p className="text-slate-200 mt-1">
                    {rtmPrompt.winnerCode} bid {formatCurrency(rtmPrompt.price, mode.league)} for your former star{' '}
                    <strong>{rtmPrompt.player.name}</strong>. Use 1 RTM card to match?
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      const p = rtmPrompt;
                      setRtmPrompt(null);
                      finalizeSale(p.player, p.winnerCode, p.price, 'AUCTION');
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300"
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => {
                      const p = rtmPrompt;
                      setRtmPrompt(null);
                      finalizeSale(p.player, p.rtmTeamCode, p.price, 'RTM');
                    }}
                    className="px-4 py-2 rounded-lg bg-amber-400 text-slate-950 text-xs font-black"
                  >
                    Deploy RTM
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Your Franchise Quick Strip */}
          <div className="bg-[#101418] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <TeamCrest code={userTeam.code} size="sm" />
              <div>
                <div className="font-bold text-white">{userTeam.name}</div>
                <div className="text-[11px] text-slate-400">
                  Squad {userTeam.roster.length}/{mode.maxSquad} • Overseas{' '}
                  {getOverseasCount(userTeam.roster)}/{mode.maxOverseas}
                  {mode.rtmEnabled && ` • ${userTeam.rtmRemaining} RTM left`}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Purse Remaining</div>
              <div className="text-base font-black text-emerald-400 tabular-nums">
                {formatCurrency(userTeam.purse, mode.league)}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT: Live Activity & Shareable Signing Cards */}
        <aside
          className={`lg:col-span-3 bg-[#101418] border border-slate-800 rounded-2xl p-3 space-y-2.5 max-h-[calc(100vh-190px)] overflow-y-auto ${
            mobileTab === 'FEED' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="px-1.5 py-1 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Live Activity
            </h3>
            <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Feed
            </span>
          </div>

          <div className="space-y-2">
            {activity.map((item) => {
              if ((item.type === 'SOLD' || item.type === 'RTM') && item.player && item.teamCode && item.amount) {
                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/10 to-[#0B0E12] border border-emerald-500/40 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">
                        {item.type === 'RTM' ? 'RTM SIGNED' : 'SOLD'}
                      </span>
                      <button
                        onClick={() =>
                          exportSoldCardPNG(
                            item.player!,
                            item.teamCode!,
                            item.amount!,
                            item.managerName || item.teamCode!,
                            mode.league
                          )
                        }
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-emerald-400 text-[10px] font-bold text-slate-200 flex items-center gap-1"
                        title="Save Signing Card PNG"
                      >
                        <Download className="w-3 h-3 text-emerald-400" />
                        Save
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <TeamCrest code={item.teamCode} size="xs" />
                        <PlayerAvatar id={item.player.id} name={item.player.name} countryCode={item.player.countryCode} size="xs" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {item.player.name}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {item.player.role} • {item.teamCode}
                          </div>
                        </div>
                      </div>
                      <div className="text-xs font-black text-emerald-400 tabular-nums shrink-0">
                        {formatCurrency(item.amount, mode.league)}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="px-3 py-2 rounded-lg bg-[#0B0E12] border border-slate-800/80 text-[11px] text-slate-300 flex items-center justify-between gap-2"
                >
                  <span className={item.type === 'UNSOLD' ? 'text-rose-400' : ''}>
                    {item.message}
                  </span>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Fast Forward Confirmation Modal */}
      {showFastForwardConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101418] border border-slate-800 rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5">
              <FastForward className="w-5 h-5 text-emerald-400" />
              <h3 className="font-display text-2xl font-black uppercase text-white">
                Fast Forward Auction?
              </h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Our AI engine will simulate the remaining {queue.length - currentIndex} players across all franchises using role valuations and minimum-slot purse reserves, then open the Post-Auction Summary &amp; Squad Ratings.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowFastForwardConfirm(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300"
              >
                Keep Playing
              </button>
              <button
                onClick={handleFastForward}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black"
              >
                Simulate &amp; Finish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Participants Modal */}
      {showParticipants && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101418] border border-slate-800 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-xl font-black uppercase text-white">
                Room Participants ({teams.length} Seats)
              </h3>
              <button
                onClick={() => setShowParticipants(false)}
                className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-2 max-h-96 overflow-y-auto">
              {teams.map((t) => (
                <div
                  key={t.code}
                  className="p-2.5 rounded-xl bg-[#0B0E12] border border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5">
                    <TeamCrest code={t.code} size="xs" />
                    <div>
                      <div className="text-xs font-bold text-white">
                        {t.name}{' '}
                        {t.code === userTeamCode && (
                          <span className="text-emerald-400">(You)</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1">
                        {t.isHuman ? 'Human Manager' : 'AI Bot'} • {t.managerName}
                      </div>
                    </div>
                  </div>
                  {isHost && t.isHuman && t.code !== userTeamCode ? (
                    <button
                      onClick={() => {
                        syncRef.current?.send({ type: 'KICK', teamCode: t.code });
                        setTeams((prev) =>
                          prev.map((x) =>
                            x.code === t.code
                              ? { ...x, isHuman: false, managerName: 'AI Bot' }
                              : x
                          )
                        );
                      }}
                      className="px-2.5 py-1 rounded bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[10px] font-bold flex items-center gap-1"
                    >
                      <UserMinus className="w-3 h-3" /> Kick
                    </button>
                  ) : (
                    <span className="text-[10px] text-slate-500 flex items-center gap-1">
                      {!t.isHuman && <Bot className="w-3 h-3" />}
                      {t.isHuman ? 'Active' : 'Bot'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Roster & Pool Modal */}
      <RosterModal
        isOpen={showRosterModal}
        onClose={() => setShowRosterModal(false)}
        league={mode.league}
        queue={queue}
        currentIndex={currentIndex}
        soldItems={soldItems}
        unsoldPlayers={unsoldPlayers}
        onRequeueUnsold={() => {
          setQueue((prev) => [...prev, ...unsoldPlayers]);
          setUnsoldPlayers([]);
        }}
      />
    </div>
  );
};
