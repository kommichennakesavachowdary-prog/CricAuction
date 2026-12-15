import { useEffect, useState } from 'react';
import {
  AuctionModeId,
  CompletedAuctionRecord,
  GameThemeId,
  LeagueId,
  Player,
  RoomSettings,
  RosterPlayer,
  TeamState,
  VoiceSettings,
} from './types';
import { getModeConfig } from './data/modes';
import { getFranchisesForLeague } from './data/franchises';
import { buildAuctionQueue } from './data/players';
import { getAllRetainedPlayerIds, getRetainedRoster } from './data/retentions';
import { autoPickPlayingXI, evaluateSquad } from './engine/aiEngine';
import { generateRoomCode } from './engine/multiplayer';
import {
  loadAuctionHistory,
  loadManagerName,
  loadTheme,
  loadTrophies,
  loadVoiceSettings,
  saveCompletedAuction,
  saveManagerName,
  saveTheme,
  saveVoiceSettings,
} from './utils/storage';
import { AppRoute, Navbar } from './components/Navbar';
import { LandingHub } from './components/LandingHub';
import { LiveAuctionRoom } from './components/LiveAuctionRoom';
import { SoldPlayerItem } from './components/RosterModal';
import { SummaryPage } from './components/SummaryPage';
import { TournamentPage } from './components/TournamentPage';
import { TradeModal } from './components/TradeModal';
import { SettingsModal } from './components/SettingsModal';
import { MiniGamesPage } from './components/MiniGamesPage';
import { StatsPage } from './components/StatsPage';
import { GuidePage } from './components/GuidePage';

function createInitialTeams(
  modeId: AuctionModeId,
  userTeamCode: string,
  managerName: string
): TeamState[] {
  const mode = getModeConfig(modeId);
  const templates = getFranchisesForLeague(mode.league);

  return templates.map((f) => {
    const isHuman = f.code === userTeamCode;
    const retained = mode.hasRetentions ? getRetainedRoster(f.code) : { roster: [], spent: 0 };
    return {
      code: f.code,
      name: f.name,
      short: f.short,
      league: f.league,
      primary: f.primary,
      secondary: f.secondary,
      managerName: isHuman ? managerName : f.aiGmName,
      isHuman,
      archetype: f.archetype,
      purse: Math.max(0, mode.salaryCap - retained.spent),
      initialPurse: mode.salaryCap,
      rtmRemaining: mode.rtmEnabled ? f.defaultRtm : 0,
      roster: retained.roster,
      playingXiIds: [],
      passedCurrent: false,
    };
  });
}

export function App() {
  const [route, setRoute] = useState<AppRoute>('HUB');
  const [theme, setTheme] = useState<GameThemeId>(loadTheme);
  const [managerName, setManagerName] = useState<string>(loadManagerName);
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(loadVoiceSettings);
  const [roomSettings, setRoomSettings] = useState<RoomSettings>({
    timerSeconds: 10,
    isPublic: false,
  });

  const [selectedLeague, setSelectedLeague] = useState<LeagueId>('IPL');
  const [selectedMode, setSelectedMode] = useState<AuctionModeId>('MINI_2027');
  const [selectedTeamCode, setSelectedTeamCode] = useState<string>('MI');

  // Active auction session
  const [roomCode, setRoomCode] = useState<string>('SOLO01');
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [isHost, setIsHost] = useState(true);
  const [sessionTeams, setSessionTeams] = useState<TeamState[]>([]);
  const [sessionQueue, setSessionQueue] = useState<Player[]>([]);
  const [preTradeTeams, setPreTradeTeams] = useState<TeamState[] | null>(null);
  const [liveTradeTeamsOverride, setLiveTradeTeamsOverride] = useState<TeamState[] | null>(null);

  // Summary, Tournament & History
  const [history, setHistory] = useState<CompletedAuctionRecord[]>(loadAuctionHistory);
  const [trophies, setTrophies] = useState(loadTrophies);
  const [activeSummary, setActiveSummary] = useState<CompletedAuctionRecord | null>(null);

  // Modals
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [tradeContext, setTradeContext] = useState<'NONE' | 'PRE' | 'LIVE' | 'SUMMARY'>('NONE');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const activeModeConfig = getModeConfig(selectedMode);

  const handleUpdateTheme = (next: GameThemeId) => {
    setTheme(next);
    saveTheme(next);
  };

  const handleUpdateManagerName = (name: string) => {
    setManagerName(name);
    saveManagerName(name);
  };

  const handleUpdateVoiceSettings = (next: VoiceSettings) => {
    setVoiceSettings(next);
    saveVoiceSettings(next);
  };

  const launchRoom = (
    multiplayer: boolean,
    host: boolean,
    customCode?: string,
    overrideTeam?: string
  ) => {
    const teamCode = overrideTeam ?? selectedTeamCode;
    if (overrideTeam) setSelectedTeamCode(overrideTeam);

    const mode = getModeConfig(selectedMode);
    const teams =
      preTradeTeams && preTradeTeams.length > 0 && preTradeTeams[0].league === mode.league
        ? preTradeTeams.map((t) => ({
            ...t,
            isHuman: t.code === teamCode,
            managerName: t.code === teamCode ? managerName : t.managerName,
          }))
        : createInitialTeams(selectedMode, teamCode, managerName);

    const retainedIds = mode.hasRetentions ? getAllRetainedPlayerIds() : new Set<string>();
    const queue = buildAuctionQueue(selectedMode, retainedIds);

    setRoomCode(customCode ?? generateRoomCode());
    setIsMultiplayer(multiplayer);
    setIsHost(host);
    setSessionTeams(teams);
    setSessionQueue(queue);
    setLiveTradeTeamsOverride(null);
    setPreTradeTeams(null);
    setRoute('AUCTION');
  };

  const handleFinishAuction = (finalTeams: TeamState[], soldItems: SoldPlayerItem[]) => {
    const mode = getModeConfig(selectedMode);
    const teamsWithXi = finalTeams.map((t) => ({
      ...t,
      playingXiIds:
        t.playingXiIds.length > 0 ? t.playingXiIds : autoPickPlayingXI(t.roster, mode.maxXiOverseas),
    }));

    const evals = teamsWithXi
      .map((t) => ({ code: t.code, score: evaluateSquad(t, mode).overall }))
      .sort((a, b) => b.score - a.score);

    const topBuys = [...soldItems]
      .sort((a, b) => b.price - a.price)
      .slice(0, 15)
      .map((s) => ({
        playerName: s.player.name,
        role: s.player.role,
        country: s.player.country,
        teamCode: s.teamCode,
        price: s.price,
      }));

    const record: CompletedAuctionRecord = {
      id: `${roomCode}-${Date.now()}`,
      roomCode,
      modeId: mode.id,
      modeName: mode.name,
      league: mode.league,
      isMultiplayer,
      userTeamCode: selectedTeamCode,
      managerName,
      completedAt: Date.now(),
      teams: teamsWithXi,
      topBuys,
      winnerTeamCode: evals[0]?.code ?? selectedTeamCode,
      winnerScore: evals[0]?.score ?? 80,
    };

    saveCompletedAuction(record);
    setHistory(loadAuctionHistory());
    setActiveSummary(record);
    setRoute('SUMMARY');
  };

  const executeTradeOnTeams = (
    teams: TeamState[],
    partnerCode: string,
    outgoingPlayer: RosterPlayer | null,
    incomingPlayer: RosterPlayer
  ): TeamState[] => {
    const netCostForUser = outgoingPlayer
      ? incomingPlayer.soldPrice - outgoingPlayer.soldPrice
      : incomingPlayer.soldPrice;

    return teams.map((t) => {
      if (t.code === selectedTeamCode) {
        const nextRoster = t.roster.filter((p) => p.id !== outgoingPlayer?.id);
        nextRoster.push({ ...incomingPlayer, acquiredVia: 'TRADED' });
        return {
          ...t,
          purse: t.purse - netCostForUser,
          roster: nextRoster,
          playingXiIds: [],
        };
      }
      if (t.code === partnerCode) {
        const nextRoster = t.roster.filter((p) => p.id !== incomingPlayer.id);
        if (outgoingPlayer) {
          nextRoster.push({ ...outgoingPlayer, acquiredVia: 'TRADED' });
        }
        return {
          ...t,
          purse: t.purse + netCostForUser,
          roster: nextRoster,
          playingXiIds: [],
        };
      }
      return t;
    });
  };

  const activeTradeTeams =
    tradeContext === 'PRE'
      ? preTradeTeams ?? createInitialTeams(selectedMode, selectedTeamCode, managerName)
      : tradeContext === 'LIVE'
      ? sessionTeams
      : tradeContext === 'SUMMARY' && activeSummary
      ? activeSummary.teams
      : [];

  return (
    <div className="min-h-screen text-slate-100 flex flex-col">
      <Navbar
        route={route}
        onNavigate={(r) => setRoute(r)}
        managerName={managerName}
        trophyCount={trophies.length}
        voiceSettings={voiceSettings}
        onToggleSound={() =>
          handleUpdateVoiceSettings({
            ...voiceSettings,
            soundEnabled: !voiceSettings.soundEnabled,
          })
        }
        onToggleVoice={() =>
          handleUpdateVoiceSettings({
            ...voiceSettings,
            voiceEnabled: !voiceSettings.voiceEnabled,
          })
        }
        onOpenSettings={() => setShowSettingsModal(true)}
        inActiveAuction={route === 'AUCTION'}
      />

      <main className="flex-1">
        {route === 'HUB' && (
          <LandingHub
            managerName={managerName}
            onUpdateManagerName={handleUpdateManagerName}
            selectedLeague={selectedLeague}
            onSelectLeague={setSelectedLeague}
            selectedMode={selectedMode}
            onSelectMode={(m) => {
              setSelectedMode(m);
              setPreTradeTeams(null);
            }}
            selectedTeamCode={selectedTeamCode}
            onSelectTeamCode={setSelectedTeamCode}
            onStartSoloAuction={() => launchRoom(false, true)}
            onOpenPreTrade={() => {
              if (!preTradeTeams) {
                setPreTradeTeams(createInitialTeams(selectedMode, selectedTeamCode, managerName));
              }
              setTradeContext('PRE');
            }}
            onCreateMultiplayerRoom={(isPublic) => {
              setRoomSettings((prev) => ({ ...prev, isPublic }));
              launchRoom(true, true);
            }}
            onJoinMultiplayerRoom={(code, team) => launchRoom(true, false, code, team)}
            history={history}
            trophyCount={trophies.length}
            onViewSummaryRecord={(rec) => {
              setActiveSummary(rec);
              setSelectedMode(rec.modeId);
              setRoute('SUMMARY');
            }}
            onPlaySummaryTournament={(rec) => {
              setActiveSummary(rec);
              setSelectedMode(rec.modeId);
              setRoute('TOURNAMENT');
            }}
            onNavigate={setRoute}
          />
        )}

        {route === 'AUCTION' && (
          <LiveAuctionRoom
            roomCode={roomCode}
            isMultiplayer={isMultiplayer}
            isHost={isHost}
            mode={activeModeConfig}
            initialTeams={sessionTeams}
            initialQueue={sessionQueue}
            userTeamCode={selectedTeamCode}
            managerName={managerName}
            voiceSettings={voiceSettings}
            roomSettings={roomSettings}
            onOpenSettings={() => setShowSettingsModal(true)}
            onOpenTrade={(currentTeams) => {
              setSessionTeams(currentTeams);
              setTradeContext('LIVE');
            }}
            onExitToHub={() => setRoute('HUB')}
            onFinishAuction={handleFinishAuction}
            externalTeamsOverride={liveTradeTeamsOverride}
          />
        )}

        {route === 'SUMMARY' && activeSummary && (
          <SummaryPage
            record={activeSummary}
            onUpdateTeams={(nextTeams) => {
              const updated = { ...activeSummary, teams: nextTeams };
              setActiveSummary(updated);
              saveCompletedAuction(updated);
              setHistory(loadAuctionHistory());
            }}
            onOpenTrade={() => setTradeContext('SUMMARY')}
            onPlayTournament={() => setRoute('TOURNAMENT')}
            onBackToHub={() => setRoute('HUB')}
          />
        )}

        {route === 'TOURNAMENT' && activeSummary && (
          <TournamentPage
            record={activeSummary}
            soundEnabled={voiceSettings.soundEnabled}
            onBackToSummary={() => setRoute('SUMMARY')}
            onBackToHub={() => setRoute('HUB')}
            onTrophyEarned={() => setTrophies(loadTrophies())}
          />
        )}

        {route === 'MINI_GAMES' && <MiniGamesPage />}
        {route === 'STATS' && <StatsPage history={history} />}
        {route === 'GUIDE' && <GuidePage />}
      </main>

      <footer className="border-t border-slate-900 bg-theme-canvas py-5 px-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>CrickAuction Gold — Stadium Auction &amp; Championship Simulator</span>
          <div className="flex items-center gap-4">
            <button onClick={() => setRoute('HUB')} className="hover:text-slate-300">
              Auction Hub
            </button>
            <button onClick={() => setRoute('MINI_GAMES')} className="hover:text-slate-300">
              Mini Games
            </button>
            <button onClick={() => setRoute('STATS')} className="hover:text-slate-300">
              Stats
            </button>
            <button onClick={() => setRoute('GUIDE')} className="hover:text-slate-300">
              Guide
            </button>
          </div>
        </div>
      </footer>

      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        theme={theme}
        onUpdateTheme={handleUpdateTheme}
        voiceSettings={voiceSettings}
        onUpdateVoiceSettings={handleUpdateVoiceSettings}
        roomSettings={roomSettings}
        onUpdateRoomSettings={setRoomSettings}
        isHost={isHost}
      />

      <TradeModal
        isOpen={tradeContext !== 'NONE'}
        onClose={() => setTradeContext('NONE')}
        teams={activeTradeTeams}
        userTeamCode={selectedTeamCode}
        mode={activeModeConfig}
        onExecuteTrade={(partnerCode, outgoing, incoming) => {
          const next = executeTradeOnTeams(activeTradeTeams, partnerCode, outgoing, incoming);
          if (tradeContext === 'PRE') {
            setPreTradeTeams(next);
          } else if (tradeContext === 'LIVE') {
            setSessionTeams(next);
            setLiveTradeTeamsOverride(next);
          } else if (tradeContext === 'SUMMARY' && activeSummary) {
            const updated = { ...activeSummary, teams: next };
            setActiveSummary(updated);
            saveCompletedAuction(updated);
            setHistory(loadAuctionHistory());
          }
        }}
      />
    </div>
  );
}

export default App;
