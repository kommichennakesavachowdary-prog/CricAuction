import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Crown,
  Download,
  FastForward,
  Flame,
  Play,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { CompletedAuctionRecord, TeamState } from '../types';
import { getModeConfig } from '../data/modes';
import {
  BattingStrategy,
  BowlingStrategy,
  computeMatchResult,
  computeStandings,
  createInnings,
  formatOvers,
  generateLeagueSchedule,
  getTournamentLeaders,
  isInningsDone,
  LiveMatchState,
  simulateMatchInstant,
  stepBall,
  TournamentFixture,
} from '../engine/matchEngine';
import { playTone } from '../engine/audio';
import { exportChampionTrophyPNG } from '../utils/cardExport';
import { saveTrophy } from '../utils/storage';
import { TeamCrest } from './TeamCrest';
import { PlayerAvatar } from './PlayerAvatar';

interface TournamentPageProps {
  record: CompletedAuctionRecord;
  soundEnabled: boolean;
  onBackToSummary: () => void;
  onBackToHub: () => void;
  onTrophyEarned?: () => void;
}

export const TournamentPage: React.FC<TournamentPageProps> = ({
  record,
  soundEnabled,
  onBackToSummary,
  onBackToHub,
  onTrophyEarned,
}) => {
  const mode = getModeConfig(record.modeId);
  const [fixtures, setFixtures] = useState<TournamentFixture[]>(() =>
    generateLeagueSchedule(record.teams, record.league)
  );
  const [tab, setTab] = useState<'MATCHES' | 'STANDINGS' | 'LEADERS' | 'PLAYOFFS'>('MATCHES');
  const [liveMatch, setLiveMatch] = useState<LiveMatchState | null>(null);
  const [championInfo, setChampionInfo] = useState<{
    champion: TeamState;
    runnerUpCode: string;
    marginText: string;
    mvpName: string;
  } | null>(null);

  const standings = useMemo(
    () => computeStandings(record.teams, fixtures),
    [record.teams, fixtures]
  );

  const leaders = useMemo(() => getTournamentLeaders(fixtures), [fixtures]);

  const userFixtures = useMemo(
    () =>
      fixtures.filter(
        (f) => f.homeCode === record.userTeamCode || f.awayCode === record.userTeamCode
      ),
    [fixtures, record.userTeamCode]
  );

  const nextUserFixture = userFixtures.find((f) => !f.result) ?? null;
  const leagueFixtures = fixtures.filter((f) => f.stage === 'LEAGUE');
  const allLeagueDone = leagueFixtures.every((f) => Boolean(f.result));
  const playoffFixtures = fixtures.filter((f) => f.stage !== 'LEAGUE');

  const getTeam = (code: string) => record.teams.find((t) => t.code === code)!;

  const ensurePlayoffProgression = (updatedFixtures: TournamentFixture[]) => {
    const leagueDone = updatedFixtures
      .filter((f) => f.stage === 'LEAGUE')
      .every((f) => Boolean(f.result));
    if (!leagueDone) return updatedFixtures;

    const st = computeStandings(record.teams, updatedFixtures);
    const hasQ1 = updatedFixtures.some((f) => f.stage === 'QUALIFIER_1');
    const nextList = [...updatedFixtures];

    if (!hasQ1 && st.length >= 4) {
      const venues = record.league === 'HUNDRED' ? "Lord's Cricket Ground, London" : 'Wankhede Stadium, Mumbai';
      nextList.push(
        {
          id: 'PO-Q1',
          round: 99,
          stage: 'QUALIFIER_1',
          homeCode: st[0].teamCode,
          awayCode: st[1].teamCode,
          venue: venues,
        },
        {
          id: 'PO-ELIM',
          round: 99,
          stage: 'ELIMINATOR',
          homeCode: st[2].teamCode,
          awayCode: st[3].teamCode,
          venue: record.league === 'HUNDRED' ? 'The Kia Oval, London' : 'MA Chidambaram Stadium, Chepauk',
        }
      );
    }

    const q1 = nextList.find((f) => f.stage === 'QUALIFIER_1');
    const elim = nextList.find((f) => f.stage === 'ELIMINATOR');
    const hasQ2 = nextList.some((f) => f.stage === 'QUALIFIER_2');
    if (q1?.result && elim?.result && !hasQ2) {
      nextList.push({
        id: 'PO-Q2',
        round: 100,
        stage: 'QUALIFIER_2',
        homeCode: q1.result.loserCode,
        awayCode: elim.result.winnerCode,
        venue: record.league === 'HUNDRED' ? 'Edgbaston, Birmingham' : 'Eden Gardens, Kolkata',
      });
    }

    const q2 = nextList.find((f) => f.stage === 'QUALIFIER_2');
    const hasFinal = nextList.some((f) => f.stage === 'FINAL');
    if (q1?.result && q2?.result && !hasFinal) {
      nextList.push({
        id: 'PO-FINAL',
        round: 101,
        stage: 'FINAL',
        homeCode: q1.result.winnerCode,
        awayCode: q2.result.winnerCode,
        venue:
          record.league === 'HUNDRED'
            ? "Lord's Cricket Ground, London"
            : 'Narendra Modi Stadium, Ahmedabad',
      });
    }

    const finalMatch = nextList.find((f) => f.stage === 'FINAL');
    if (finalMatch?.result && !championInfo) {
      const champTeam = getTeam(finalMatch.result.winnerCode);
      const topLeaders = getTournamentLeaders(nextList);
      const mvp = topLeaders.orangeCap[0]?.name || finalMatch.result.manOfTheMatch.name;
      setChampionInfo({
        champion: champTeam,
        runnerUpCode: finalMatch.result.loserCode,
        marginText: finalMatch.result.marginText,
        mvpName: mvp,
      });
      playTone('SOLD', soundEnabled);
      saveTrophy({
        id: `trophy-${record.id}-${Date.now()}`,
        championCode: champTeam.code,
        championName: champTeam.name,
        runnerUpCode: finalMatch.result.loserCode,
        modeName: record.modeName,
        mvpName: mvp,
        wonByUser: champTeam.code === record.userTeamCode,
        timestamp: Date.now(),
      });
      onTrophyEarned?.();
    }

    return nextList;
  };

  const commitFixtureResult = (fixtureId: string, result: NonNullable<TournamentFixture['result']>) => {
    setFixtures((prev) => {
      const updated = prev.map((f) => (f.id === fixtureId ? { ...f, result } : f));
      return ensurePlayoffProgression(updated);
    });
  };

  const simSingleFixture = (fixture: TournamentFixture) => {
    const res = simulateMatchInstant(fixture, record.teams, record.league, mode.maxXiOverseas);
    commitFixtureResult(fixture.id, res);
  };

  const simAllOtherLeague = () => {
    setFixtures((prev) => {
      const updated = prev.map((f) => {
        if (f.stage !== 'LEAGUE' || f.result) return f;
        if (f.homeCode === record.userTeamCode || f.awayCode === record.userTeamCode) return f;
        return {
          ...f,
          result: simulateMatchInstant(f, record.teams, record.league, mode.maxXiOverseas),
        };
      });
      return ensurePlayoffProgression(updated);
    });
  };

  const simEntireLeagueStage = () => {
    setFixtures((prev) => {
      const updated = prev.map((f) => {
        if (f.stage !== 'LEAGUE' || f.result) return f;
        return {
          ...f,
          result: simulateMatchInstant(f, record.teams, record.league, mode.maxXiOverseas),
        };
      });
      return ensurePlayoffProgression(updated);
    });
    setTab('PLAYOFFS');
  };

  const startInteractiveMatch = (fixture: TournamentFixture) => {
    const home = getTeam(fixture.homeCode);
    const away = getTeam(fixture.awayCode);
    const userWonToss =
      (fixture.homeCode === record.userTeamCode || fixture.awayCode === record.userTeamCode) &&
      Math.random() < 0.55;
    const tossWinner = userWonToss
      ? record.userTeamCode
      : Math.random() < 0.5
      ? home.code
      : away.code;
    const aiDecision: 'BAT' | 'BOWL' = Math.random() < 0.5 ? 'BAT' : 'BOWL';

    const batFirst =
      tossWinner === home.code
        ? aiDecision === 'BAT'
          ? home
          : away
        : aiDecision === 'BAT'
        ? away
        : home;
    const bowlFirst = batFirst.code === home.code ? away : home;

    setLiveMatch({
      fixture,
      tossWinner,
      tossDecision: aiDecision,
      phase: tossWinner === record.userTeamCode ? 'TOSS' : 'INNINGS_1',
      innings1: createInnings(batFirst, bowlFirst, record.league, mode.maxXiOverseas),
      innings2: null,
      battingStrategy: 'BALANCED',
      bowlingStrategy: 'BALANCED',
    });
  };

  const chooseToss = (decision: 'BAT' | 'BOWL') => {
    if (!liveMatch) return;
    const home = getTeam(liveMatch.fixture.homeCode);
    const away = getTeam(liveMatch.fixture.awayCode);
    const userIsHome = home.code === record.userTeamCode;
    const batFirst =
      decision === 'BAT'
        ? userIsHome
          ? home
          : away
        : userIsHome
        ? away
        : home;
    const bowlFirst = batFirst.code === home.code ? away : home;

    setLiveMatch({
      ...liveMatch,
      tossDecision: decision,
      phase: 'INNINGS_1',
      innings1: createInnings(batFirst, bowlFirst, record.league, mode.maxXiOverseas),
    });
  };

  const advanceLiveMatch = (ballsCount: number) => {
    if (!liveMatch) return;
    if (liveMatch.phase === 'INNINGS_1') {
      let inn = liveMatch.innings1;
      for (let i = 0; i < ballsCount; i++) {
        if (isInningsDone(inn)) break;
        inn = stepBall(inn, liveMatch.battingStrategy, liveMatch.bowlingStrategy);
      }
      if (isInningsDone(inn)) {
        playTone('GAVEL', soundEnabled);
        const bat2 = getTeam(inn.bowlingCode);
        const bowl2 = getTeam(inn.battingCode);
        setLiveMatch({
          ...liveMatch,
          innings1: inn,
          innings2: createInnings(bat2, bowl2, record.league, mode.maxXiOverseas),
          phase: 'INNINGS_BREAK',
        });
      } else {
        setLiveMatch({ ...liveMatch, innings1: inn });
      }
    } else if (liveMatch.phase === 'INNINGS_2' && liveMatch.innings2) {
      let inn2 = liveMatch.innings2;
      const target = liveMatch.innings1.runs + 1;
      for (let i = 0; i < ballsCount; i++) {
        if (isInningsDone(inn2, target)) break;
        inn2 = stepBall(inn2, liveMatch.battingStrategy, liveMatch.bowlingStrategy, target);
      }
      if (isInningsDone(inn2, target)) {
        const res = computeMatchResult(liveMatch.fixture, liveMatch.innings1, inn2);
        playTone(res.winnerCode === record.userTeamCode ? 'SOLD' : 'UNSOLD', soundEnabled);
        commitFixtureResult(liveMatch.fixture.id, res);
        setLiveMatch({
          ...liveMatch,
          innings2: inn2,
          phase: 'COMPLETE',
          result: res,
        });
      } else {
        setLiveMatch({ ...liveMatch, innings2: inn2 });
      }
    }
  };

  const finishLiveMatchNow = () => {
    if (!liveMatch) return;
    let inn1 = liveMatch.innings1;
    while (!isInningsDone(inn1)) {
      inn1 = stepBall(inn1, liveMatch.battingStrategy, liveMatch.bowlingStrategy);
    }
    let inn2 =
      liveMatch.innings2 ??
      createInnings(
        getTeam(inn1.bowlingCode),
        getTeam(inn1.battingCode),
        record.league,
        mode.maxXiOverseas
      );
    const target = inn1.runs + 1;
    while (!isInningsDone(inn2, target)) {
      inn2 = stepBall(inn2, liveMatch.battingStrategy, liveMatch.bowlingStrategy, target);
    }
    const res = computeMatchResult(liveMatch.fixture, inn1, inn2);
    playTone(res.winnerCode === record.userTeamCode ? 'SOLD' : 'UNSOLD', soundEnabled);
    commitFixtureResult(liveMatch.fixture.id, res);
    setLiveMatch({
      ...liveMatch,
      innings1: inn1,
      innings2: inn2,
      phase: 'COMPLETE',
      result: res,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      {/* Header */}
      <div className="bg-theme-surface border border-amber-500/30 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-black uppercase flex items-center gap-1">
              <Trophy className="w-3 h-3" /> Championship Season
            </span>
            <span className="text-xs text-slate-400">
              {record.modeName} • {record.league}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-white mt-1">
            Play Matches &amp; Win The Trophy
          </h1>
          <p className="text-xs text-slate-400">
            Compete with your auctioned Playing XI through the league table, Qualifier playoffs, and the Grand Final.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onBackToSummary}
            className="px-3.5 py-2 rounded-xl bg-theme-elevated border border-slate-700 hover:border-amber-500/40 text-xs font-bold text-slate-200 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Squad Report
          </button>
          <button
            onClick={onBackToHub}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
          >
            Hub
          </button>
        </div>
      </div>

      {/* CHAMPION TROPHY CEREMONY */}
      {championInfo && (
        <div className="bg-gradient-to-br from-amber-500/20 via-[#12192E] to-amber-600/10 border-2 border-amber-400/70 rounded-2xl p-6 text-center space-y-4 shadow-2xl shadow-amber-500/10">
          <div className="w-16 h-16 rounded-full bg-amber-400/20 border border-amber-400 flex items-center justify-center mx-auto text-amber-300">
            <Crown className="w-9 h-9" />
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-widest text-amber-300">
              {record.modeName} Champions
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-black uppercase text-white mt-1">
              {championInfo.champion.name} Lift The Trophy!
            </h2>
            <p className="text-sm text-amber-200 font-semibold mt-1">
              {championInfo.marginText} vs {championInfo.runnerUpCode} • Player of the Tournament:{' '}
              {championInfo.mvpName}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() =>
                exportChampionTrophyPNG(
                  championInfo.champion,
                  championInfo.runnerUpCode,
                  record.modeName,
                  championInfo.marginText,
                  championInfo.mvpName
                )
              }
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Export Champions Trophy Poster (PNG)
            </button>
          </div>
        </div>
      )}

      {/* LIVE INTERACTIVE MATCH MODAL/STAGE */}
      {liveMatch && (
        <div className="bg-theme-surface border border-amber-500/40 rounded-2xl p-5 space-y-5 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black uppercase">
                  {liveMatch.fixture.stage.replace('_', ' ')}
                </span>
                <span className="text-xs text-slate-400">{liveMatch.fixture.venue}</span>
              </div>
              <h2 className="font-display text-2xl font-black uppercase text-white mt-1">
                {liveMatch.fixture.homeCode} vs {liveMatch.fixture.awayCode}
              </h2>
            </div>

            <button
              onClick={() => setLiveMatch(null)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white"
            >
              Close Match View
            </button>
          </div>

          {liveMatch.phase === 'TOSS' && (
            <div className="p-6 rounded-2xl bg-theme-elevated border border-slate-800 text-center space-y-4">
              <Sparkles className="w-8 h-8 text-amber-400 mx-auto" />
              <h3 className="font-display text-3xl font-black uppercase text-white">
                You Won The Toss!
              </h3>
              <p className="text-xs text-slate-300">
                Choose whether {record.userTeamCode} will bat or bowl first at {liveMatch.fixture.venue}.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => chooseToss('BAT')}
                  className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase"
                >
                  Bat First
                </button>
                <button
                  onClick={() => chooseToss('BOWL')}
                  className="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs uppercase"
                >
                  Bowl First
                </button>
              </div>
            </div>
          )}

          {liveMatch.phase === 'INNINGS_BREAK' && (
            <div className="p-6 rounded-2xl bg-theme-elevated border border-slate-800 text-center space-y-4">
              <div className="text-xs font-bold uppercase text-amber-400">Innings Break</div>
              <h3 className="font-display text-3xl font-black uppercase text-white">
                {liveMatch.innings1.battingCode}: {liveMatch.innings1.runs}/{liveMatch.innings1.wickets} (
                {formatOvers(liveMatch.innings1.balls, liveMatch.innings1.ballsPerOver)})
              </h3>
              <p className="text-sm text-sky-300 font-semibold">
                {liveMatch.innings2?.battingCode} need {liveMatch.innings1.runs + 1} runs to win!
              </p>
              <button
                onClick={() => setLiveMatch({ ...liveMatch, phase: 'INNINGS_2' })}
                className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase"
              >
                Start Chase (2nd Innings)
              </button>
            </div>
          )}

          {(liveMatch.phase === 'INNINGS_1' || liveMatch.phase === 'INNINGS_2') && (() => {
            const activeInn =
              liveMatch.phase === 'INNINGS_2' && liveMatch.innings2
                ? liveMatch.innings2
                : liveMatch.innings1;
            const striker = activeInn.lineup[activeInn.strikerIdx];
            const nonStriker = activeInn.lineup[activeInn.nonStrikerIdx];
            const bowler = activeInn.bowlers[activeInn.currentBowlerIdx % activeInn.bowlers.length];
            const sStat = striker ? activeInn.batterStats[striker.id] : null;
            const nsStat = nonStriker ? activeInn.batterStats[nonStriker.id] : null;
            const bwStat = bowler ? activeInn.bowlerStats[bowler.id] : null;
            const userIsBatting = activeInn.battingCode === record.userTeamCode;
            const target = liveMatch.phase === 'INNINGS_2' ? liveMatch.innings1.runs + 1 : undefined;
            const runsNeeded = target ? Math.max(0, target - activeInn.runs) : null;
            const ballsLeft = activeInn.maxBalls - activeInn.balls;

            return (
              <div className="space-y-4">
                {/* Live Score Banner */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 p-4 rounded-xl bg-theme-elevated border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <TeamCrest code={activeInn.battingCode} size="sm" />
                        <div>
                          <div className="text-xs font-bold text-slate-400 uppercase">
                            {liveMatch.phase === 'INNINGS_1' ? '1st Innings' : '2nd Innings Chase'}
                          </div>
                          <div className="font-display text-4xl font-black text-white tabular-nums leading-none">
                            {activeInn.battingCode} {activeInn.runs}/{activeInn.wickets}
                            <span className="text-lg text-amber-400 ml-2">
                              ({formatOvers(activeInn.balls, activeInn.ballsPerOver)})
                            </span>
                          </div>
                        </div>
                      </div>
                      {target !== undefined && (
                        <div className="text-right">
                          <div className="text-[11px] font-bold text-sky-400 uppercase">
                            Target {target}
                          </div>
                          <div className="text-xs font-bold text-white">
                            Need {runsNeeded} off {ballsLeft}b
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Recent Balls */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-800">
                      <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                        Recent:
                      </span>
                      {activeInn.recentBalls.map((b, i) => (
                        <span
                          key={i}
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
                            b === 'W'
                              ? 'bg-rose-500 text-white'
                              : b === '6'
                              ? 'bg-amber-400 text-slate-950'
                              : b === '4'
                              ? 'bg-sky-500 text-slate-950'
                              : 'bg-slate-800 text-slate-200'
                          }`}
                        >
                          {b}
                        </span>
                      ))}
                    </div>

                    {/* Batters & Bowler with Photos */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                      {striker && sStat && (
                        <div className="p-2.5 rounded-lg bg-[#070B14] border border-amber-500/40 flex items-center gap-2">
                          <PlayerAvatar
                            id={striker.id}
                            name={striker.name}
                            countryCode={striker.countryCode}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-amber-300 truncate">
                              * {striker.name}
                            </div>
                            <div className="text-xs font-black text-white tabular-nums">
                              {sStat.runs} ({sStat.balls})
                            </div>
                          </div>
                        </div>
                      )}
                      {nonStriker && nsStat && (
                        <div className="p-2.5 rounded-lg bg-[#070B14] border border-slate-800 flex items-center gap-2">
                          <PlayerAvatar
                            id={nonStriker.id}
                            name={nonStriker.name}
                            countryCode={nonStriker.countryCode}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-slate-300 truncate">
                              {nonStriker.name}
                            </div>
                            <div className="text-xs font-black text-white tabular-nums">
                              {nsStat.runs} ({nsStat.balls})
                            </div>
                          </div>
                        </div>
                      )}
                      {bowler && bwStat && (
                        <div className="p-2.5 rounded-lg bg-[#070B14] border border-sky-500/40 flex items-center gap-2">
                          <PlayerAvatar
                            id={bowler.id}
                            name={bowler.name}
                            countryCode={bowler.countryCode}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-sky-300 truncate">
                              Bowl: {bowler.name}
                            </div>
                            <div className="text-xs font-black text-white tabular-nums">
                              {bwStat.wickets}-{bwStat.runs} ({formatOvers(bwStat.balls, activeInn.ballsPerOver)})
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Tactical Controls */}
                  <div className="lg:col-span-5 p-4 rounded-xl bg-theme-elevated border border-slate-800 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase text-amber-400">
                        {userIsBatting ? 'Batting Tactics' : 'Bowling Tactics'}
                      </div>
                      {userIsBatting ? (
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['ANCHOR', 'BALANCED', 'AGGRESSIVE'] as BattingStrategy[]).map((s) => (
                            <button
                              key={s}
                              onClick={() => setLiveMatch({ ...liveMatch, battingStrategy: s })}
                              className={`py-2 rounded-lg text-[11px] font-bold border ${
                                liveMatch.battingStrategy === s
                                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                                  : 'bg-slate-900 text-slate-300 border-slate-800'
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['SPIN_CHOKE', 'BALANCED', 'PACE_ATTACK'] as BowlingStrategy[]).map((s) => (
                            <button
                              key={s}
                              onClick={() => setLiveMatch({ ...liveMatch, bowlingStrategy: s })}
                              className={`py-2 rounded-lg text-[11px] font-bold border ${
                                liveMatch.bowlingStrategy === s
                                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                                  : 'bg-slate-900 text-slate-300 border-slate-800'
                              }`}
                            >
                              {s.replace('_', ' ')}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => advanceLiveMatch(1)}
                        className="py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-white"
                      >
                        Next Ball
                      </button>
                      <button
                        onClick={() => advanceLiveMatch(activeInn.ballsPerOver)}
                        className="py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Play Over
                      </button>
                      <button
                        onClick={() => advanceLiveMatch(activeInn.ballsPerOver * 5)}
                        className="py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-300 text-xs font-bold"
                      >
                        Play 5 Overs
                      </button>
                      <button
                        onClick={finishLiveMatchNow}
                        className="py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <FastForward className="w-3.5 h-3.5" /> Finish Match
                      </button>
                    </div>
                  </div>
                </div>

                {/* Commentary Feed */}
                <div className="p-3.5 rounded-xl bg-theme-elevated border border-slate-800 max-h-40 overflow-y-auto space-y-1">
                  {activeInn.commentary.map((c, idx) => (
                    <div key={idx} className="text-xs text-slate-300">
                      {c}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {liveMatch.phase === 'COMPLETE' && liveMatch.result && (
            <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/15 to-[#070B14] border border-amber-500/50 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase text-amber-400">Match Result</div>
                  <h3 className="font-display text-3xl font-black uppercase text-white">
                    {liveMatch.result.marginText}
                  </h3>
                  <div className="text-xs text-slate-300 mt-1">
                    {liveMatch.result.innings1.battingCode}: {liveMatch.result.innings1.runs}/{liveMatch.result.innings1.wickets} •{' '}
                    {liveMatch.result.innings2.battingCode}: {liveMatch.result.innings2.runs}/{liveMatch.result.innings2.wickets}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#0D1424] border border-amber-500/40 flex items-center gap-2.5">
                  <Award className="w-5 h-5 text-amber-400 shrink-0" />
                  <div className="text-xs">
                    <div className="text-slate-400 font-semibold">Player of the Match</div>
                    <div className="font-bold text-white">
                      {liveMatch.result.manOfTheMatch.name} ({liveMatch.result.manOfTheMatch.summary})
                    </div>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setLiveMatch(null)}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
              >
                Continue Season
              </button>
            </div>
          )}
        </div>
      )}

      {/* Navigation Tabs + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'MATCHES', label: 'Your Matches', icon: <Swords className="w-3.5 h-3.5" /> },
              { id: 'STANDINGS', label: 'Points Table', icon: <Shield className="w-3.5 h-3.5" /> },
              { id: 'PLAYOFFS', label: 'Playoffs & Final', icon: <Trophy className="w-3.5 h-3.5" /> },
              { id: 'LEADERS', label: 'Orange & Purple Caps', icon: <Flame className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-theme-surface text-slate-300 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {!allLeagueDone && (
          <div className="flex flex-wrap gap-2">
            {nextUserFixture && (
              <button
                onClick={() => startInteractiveMatch(nextUserFixture)}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
              >
                <Zap className="w-3.5 h-3.5" />
                Play Next Match ({nextUserFixture.homeCode} vs {nextUserFixture.awayCode})
              </button>
            )}
            <button
              onClick={simAllOtherLeague}
              className="px-3.5 py-2 rounded-xl bg-theme-surface border border-slate-700 hover:border-sky-400 text-xs font-bold text-sky-300"
            >
              Sim AI Matches
            </button>
            <button
              onClick={simEntireLeagueStage}
              className="px-3.5 py-2 rounded-xl bg-theme-surface border border-slate-700 hover:border-amber-400 text-xs font-bold text-amber-300"
            >
              Sim to Playoffs
            </button>
          </div>
        )}
      </div>

      {/* MATCHES TAB */}
      {tab === 'MATCHES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {userFixtures.map((f) => {
            const oppCode = f.homeCode === record.userTeamCode ? f.awayCode : f.homeCode;
            return (
              <div
                key={f.id}
                className="p-4 rounded-2xl bg-theme-surface border border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <TeamCrest code={f.homeCode} size="sm" />
                  <span className="text-xs font-bold text-slate-500">vs</span>
                  <TeamCrest code={f.awayCode} size="sm" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {f.stage === 'LEAGUE' ? `Round ${f.round}` : f.stage.replace('_', ' ')} • vs{' '}
                      {oppCode}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{f.venue}</div>
                    {f.result && (
                      <div
                        className={`text-[11px] font-bold mt-0.5 ${
                          f.result.winnerCode === record.userTeamCode
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {f.result.marginText}
                      </div>
                    )}
                  </div>
                </div>

                {!f.result ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => startInteractiveMatch(f)}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black"
                    >
                      Play
                    </button>
                    <button
                      onClick={() => simSingleFixture(f)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300"
                    >
                      Sim
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] font-black px-2 py-1 rounded bg-slate-900 border border-slate-800 text-slate-300 shrink-0">
                    DONE
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* POINTS TABLE TAB */}
      {tab === 'STANDINGS' && (
        <div className="bg-theme-surface border border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-theme-elevated border-b border-slate-800 text-[10px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Franchise</th>
                  <th className="px-4 py-3">P</th>
                  <th className="px-4 py-3">W</th>
                  <th className="px-4 py-3">L</th>
                  <th className="px-4 py-3">NRR</th>
                  <th className="px-4 py-3">PTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {standings.map((row, i) => (
                  <tr
                    key={row.teamCode}
                    className={`${
                      i < 4 ? 'bg-amber-500/[0.04]' : ''
                    } ${row.teamCode === record.userTeamCode ? 'ring-1 ring-inset ring-amber-500/40' : ''}`}
                  >
                    <td className="px-4 py-3 font-mono font-bold text-slate-400">
                      {i + 1}
                      {i < 4 && <span className="ml-1 text-amber-400">Q</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <TeamCrest code={row.teamCode} size="xs" />
                        <span className="font-bold text-white">{row.teamName}</span>
                        {row.teamCode === record.userTeamCode && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-black">
                            YOU
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{row.played}</td>
                    <td className="px-4 py-3 tabular-nums text-emerald-400 font-bold">{row.won}</td>
                    <td className="px-4 py-3 tabular-nums text-rose-400">{row.lost}</td>
                    <td className="px-4 py-3 tabular-nums font-mono">
                      {row.nrr >= 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-black text-amber-400">{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PLAYOFFS TAB */}
      {tab === 'PLAYOFFS' && (
        <div className="space-y-4">
          {!allLeagueDone ? (
            <div className="bg-theme-surface border border-slate-800 rounded-2xl p-8 text-center space-y-3">
              <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
              <div className="text-sm font-bold text-white">League Stage In Progress</div>
              <p className="text-xs text-slate-400">
                Complete the league fixtures (or click Sim to Playoffs) to seed the Top 4 into Qualifier 1, Eliminator, Qualifier 2, and the Grand Final.
              </p>
              <button
                onClick={simEntireLeagueStage}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
              >
                Simulate League Stage &amp; Unlock Playoffs
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {playoffFixtures.map((f) => (
                <div
                  key={f.id}
                  className={`p-5 rounded-2xl border space-y-3 ${
                    f.stage === 'FINAL'
                      ? 'bg-gradient-to-br from-amber-500/15 to-[#0D1424] border-amber-400/60 md:col-span-2'
                      : 'bg-theme-surface border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black uppercase">
                      {f.stage.replace('_', ' ')}
                    </span>
                    <span className="text-[11px] text-slate-400">{f.venue}</span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <TeamCrest code={f.homeCode} size="md" />
                      <span className="font-display text-2xl font-black text-white">
                        {f.homeCode} vs {f.awayCode}
                      </span>
                      <TeamCrest code={f.awayCode} size="md" />
                    </div>

                    {!f.result ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => startInteractiveMatch(f)}
                          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
                        >
                          Play Live
                        </button>
                        <button
                          onClick={() => simSingleFixture(f)}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                        >
                          Sim
                        </button>
                      </div>
                    ) : (
                      <div className="text-right">
                        <div className="text-xs font-black text-amber-400">
                          {f.result.marginText}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          MOTM: {f.result.manOfTheMatch.name}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* LEADERS TAB */}
      {tab === 'LEADERS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-theme-surface border border-amber-500/30 rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-2xl font-black uppercase text-amber-400">
              Orange Cap (Most Runs)
            </h3>
            {leaders.orangeCap.length === 0 ? (
              <div className="text-xs text-slate-500 py-6">Play or simulate matches to populate Orange Cap leaders.</div>
            ) : (
              leaders.orangeCap.map((b, i) => (
                <div
                  key={b.playerId}
                  className="p-3 rounded-xl bg-theme-elevated border border-slate-800 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-black text-amber-400">#{i + 1}</span>
                    <PlayerAvatar id={b.playerId} name={b.name} size="sm" />
                    <div>
                      <div className="text-xs font-bold text-white">{b.name}</div>
                      <div className="text-[10px] text-slate-400">{b.teamCode}</div>
                    </div>
                  </div>
                  <div className="text-sm font-black text-amber-400 tabular-nums">
                    {b.runs} runs
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="bg-theme-surface border border-purple-500/30 rounded-2xl p-5 space-y-3">
            <h3 className="font-display text-2xl font-black uppercase text-purple-400">
              Purple Cap (Most Wickets)
            </h3>
            {leaders.purpleCap.length === 0 ? (
              <div className="text-xs text-slate-500 py-6">Play or simulate matches to populate Purple Cap leaders.</div>
            ) : (
              leaders.purpleCap.map((bw, i) => (
                <div
                  key={bw.playerId}
                  className="p-3 rounded-xl bg-theme-elevated border border-slate-800 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-black text-purple-400">#{i + 1}</span>
                    <PlayerAvatar id={bw.playerId} name={bw.name} size="sm" />
                    <div>
                      <div className="text-xs font-bold text-white">{bw.name}</div>
                      <div className="text-[10px] text-slate-400">{bw.teamCode}</div>
                    </div>
                  </div>
                  <div className="text-sm font-black text-purple-400 tabular-nums">
                    {bw.wickets} wkts
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
