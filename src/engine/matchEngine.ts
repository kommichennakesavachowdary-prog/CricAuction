import { LeagueId, RosterPlayer, TeamState } from '../types';
import { autoPickPlayingXI } from './aiEngine';

export type BattingStrategy = 'AGGRESSIVE' | 'BALANCED' | 'ANCHOR';
export type BowlingStrategy = 'PACE_ATTACK' | 'SPIN_CHOKE' | 'BALANCED';

export type MatchStage = 'LEAGUE' | 'QUALIFIER_1' | 'ELIMINATOR' | 'QUALIFIER_2' | 'FINAL';

export interface BatterInningsStat {
  playerId: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out: boolean;
  dismissal?: string;
}

export interface BowlerInningsStat {
  playerId: string;
  name: string;
  balls: number;
  runs: number;
  wickets: number;
}

export interface InningsState {
  battingCode: string;
  bowlingCode: string;
  runs: number;
  wickets: number;
  balls: number;
  maxBalls: number;
  ballsPerOver: number;
  strikerIdx: number;
  nonStrikerIdx: number;
  nextBatterIdx: number;
  currentBowlerIdx: number;
  lineup: RosterPlayer[];
  bowlers: RosterPlayer[];
  batterStats: Record<string, BatterInningsStat>;
  bowlerStats: Record<string, BowlerInningsStat>;
  commentary: string[];
  recentBalls: string[];
}

export interface MatchResult {
  fixtureId: string;
  stage: MatchStage;
  venue: string;
  winnerCode: string;
  loserCode: string;
  isTie: boolean;
  marginText: string;
  manOfTheMatch: { playerId: string; name: string; teamCode: string; summary: string };
  innings1: InningsState;
  innings2: InningsState;
}

export interface TournamentFixture {
  id: string;
  round: number;
  stage: MatchStage;
  homeCode: string;
  awayCode: string;
  venue: string;
  result?: MatchResult;
}

export interface StandingsRow {
  teamCode: string;
  teamName: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
  runsFor: number;
  oversFor: number;
  runsAgainst: number;
  oversAgainst: number;
  nrr: number;
}

export interface LiveMatchState {
  fixture: TournamentFixture;
  tossWinner: string;
  tossDecision: 'BAT' | 'BOWL';
  phase: 'TOSS' | 'INNINGS_1' | 'INNINGS_BREAK' | 'INNINGS_2' | 'COMPLETE';
  innings1: InningsState;
  innings2: InningsState | null;
  battingStrategy: BattingStrategy;
  bowlingStrategy: BowlingStrategy;
  result?: MatchResult;
}

const IPL_VENUES = [
  'Wankhede Stadium, Mumbai',
  'M. Chinnaswamy Stadium, Bengaluru',
  'MA Chidambaram Stadium, Chepauk',
  'Eden Gardens, Kolkata',
  'Narendra Modi Stadium, Ahmedabad',
  'Rajiv Gandhi Intl. Stadium, Hyderabad',
];

const HUNDRED_VENUES = [
  "Lord's Cricket Ground, London",
  'The Kia Oval, London',
  'Edgbaston, Birmingham',
  'Emirates Old Trafford, Manchester',
  'Headingley, Leeds',
  'Trent Bridge, Nottingham',
];

export function formatOvers(balls: number, ballsPerOver: number): string {
  if (ballsPerOver === 5) {
    return `${balls}b`;
  }
  const ov = Math.floor(balls / ballsPerOver);
  const rem = balls % ballsPerOver;
  return `${ov}.${rem}`;
}

function buildPlayingLineup(team: TeamState, maxXiOverseas: number): RosterPlayer[] {
  const xiIds =
    team.playingXiIds && team.playingXiIds.length > 0
      ? team.playingXiIds
      : autoPickPlayingXI(team.roster, maxXiOverseas);

  const selected = team.roster.filter((p) => xiIds.includes(p.id));
  const pool = selected.length > 0 ? [...selected] : [...team.roster];

  const roleOrder: Record<string, number> = {
    Batsman: 1,
    'Wicket-Keeper': 2,
    'All-Rounder': 3,
    Bowler: 4,
  };

  pool.sort((a, b) => (roleOrder[a.role] ?? 5) - (roleOrder[b.role] ?? 5) || b.rating - a.rating);

  // Pad Sprint/small rosters with club reserves so a full 10-wicket T20 match can run cleanly
  let idx = 1;
  while (pool.length < 11) {
    pool.push({
      id: `${team.code}-res-${idx}`,
      name: `${team.code} Domestic Reserve ${idx}`,
      country: team.league === 'HUNDRED' ? 'England' : 'India',
      countryCode: team.league === 'HUNDRED' ? 'GB' : 'IN',
      isOverseas: false,
      role: idx % 2 === 0 ? 'Bowler' : 'Batsman',
      set: 'UBA1',
      basePrice: 30,
      rating: 73,
      stats: { matches: 10, runs: 140, avg: 19, sr: 122, wickets: 7, econ: 8.6 },
      note: 'Squad backup',
      leagues: [team.league],
      soldPrice: 30,
      acquiredVia: 'RETAINED',
    });
    idx++;
  }

  return pool.slice(0, 11);
}

function pickBowlers(lineup: RosterPlayer[]): RosterPlayer[] {
  const specialists = lineup.filter((p) => p.role === 'Bowler' || p.role === 'All-Rounder');
  const sorted = [...specialists].sort((a, b) => b.rating - a.rating);
  if (sorted.length >= 5) return sorted.slice(0, 6);
  const extras = lineup.filter((p) => !sorted.some((s) => s.id === p.id));
  return [...sorted, ...extras].slice(0, 5);
}

export function createInnings(
  battingTeam: TeamState,
  bowlingTeam: TeamState,
  league: LeagueId,
  maxXiOverseas: number
): InningsState {
  const lineup = buildPlayingLineup(battingTeam, maxXiOverseas);
  const bowlingLineup = buildPlayingLineup(bowlingTeam, maxXiOverseas);
  const bowlers = pickBowlers(bowlingLineup);

  const batterStats: Record<string, BatterInningsStat> = {};
  lineup.forEach((p) => {
    batterStats[p.id] = {
      playerId: p.id,
      name: p.name,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: false,
    };
  });

  const bowlerStats: Record<string, BowlerInningsStat> = {};
  bowlers.forEach((p) => {
    bowlerStats[p.id] = {
      playerId: p.id,
      name: p.name,
      balls: 0,
      runs: 0,
      wickets: 0,
    };
  });

  const maxBalls = league === 'HUNDRED' ? 100 : 120;
  const ballsPerOver = league === 'HUNDRED' ? 5 : 6;

  return {
    battingCode: battingTeam.code,
    bowlingCode: bowlingTeam.code,
    runs: 0,
    wickets: 0,
    balls: 0,
    maxBalls,
    ballsPerOver,
    strikerIdx: 0,
    nonStrikerIdx: 1,
    nextBatterIdx: 2,
    currentBowlerIdx: 0,
    lineup,
    bowlers,
    batterStats,
    bowlerStats,
    commentary: [`${battingTeam.code} openers walk out to the middle.`],
    recentBalls: [],
  };
}

export function stepBall(
  inn: InningsState,
  battingStrategy: BattingStrategy,
  bowlingStrategy: BowlingStrategy,
  target?: number
): InningsState {
  if (inn.wickets >= 10 || inn.balls >= inn.maxBalls) return inn;
  if (target !== undefined && inn.runs >= target) return inn;

  const next: InningsState = {
    ...inn,
    batterStats: { ...inn.batterStats },
    bowlerStats: { ...inn.bowlerStats },
    commentary: [...inn.commentary],
    recentBalls: [...inn.recentBalls],
  };

  const striker = next.lineup[next.strikerIdx];
  const bowler = next.bowlers[next.currentBowlerIdx % next.bowlers.length];
  if (!striker || !bowler) return next;

  const sStat = { ...next.batterStats[striker.id] };
  const bStat = { ...next.bowlerStats[bowler.id] };

  // Compute outcome probabilities
  const ratingEdge = (striker.rating - bowler.rating) * 0.0025;
  const srFactor = ((striker.stats.sr || 130) - 130) * 0.0008;
  const deathBoost = next.balls > next.maxBalls * 0.72 ? 0.04 : 0;

  let wicketProb = 0.046 - ratingEdge * 0.5 + deathBoost * 0.45;
  let sixProb = 0.058 + ratingEdge + srFactor + deathBoost * 0.75;
  let fourProb = 0.115 + ratingEdge + srFactor * 0.6 + deathBoost * 0.45;
  let dotProb = 0.34 - ratingEdge * 0.6;

  if (battingStrategy === 'AGGRESSIVE') {
    sixProb += 0.035;
    fourProb += 0.03;
    wicketProb += 0.022;
    dotProb -= 0.03;
  } else if (battingStrategy === 'ANCHOR') {
    sixProb -= 0.02;
    fourProb -= 0.015;
    wicketProb -= 0.018;
    dotProb -= 0.02;
  }

  if (bowlingStrategy === 'PACE_ATTACK') {
    wicketProb += 0.012;
    fourProb += 0.01;
  } else if (bowlingStrategy === 'SPIN_CHOKE') {
    dotProb += 0.03;
    sixProb -= 0.012;
  }

  wicketProb = Math.max(0.02, Math.min(0.11, wicketProb));
  sixProb = Math.max(0.02, Math.min(0.16, sixProb));
  fourProb = Math.max(0.06, Math.min(0.22, fourProb));
  dotProb = Math.max(0.2, Math.min(0.45, dotProb));

  const r = Math.random();
  next.balls += 1;
  sStat.balls += 1;
  bStat.balls += 1;

  const ballTag = formatOvers(next.balls, next.ballsPerOver);
  let badge = '0';

  if (r < wicketProb) {
    next.wickets += 1;
    sStat.out = true;
    sStat.dismissal = `b ${bowler.name}`;
    bStat.wickets += 1;
    badge = 'W';
    next.commentary.unshift(
      `${ballTag} • WICKET! ${bowler.name} removes ${striker.name} (${sStat.runs} off ${sStat.balls})!`
    );
    if (next.wickets < 10 && next.nextBatterIdx < next.lineup.length) {
      next.strikerIdx = next.nextBatterIdx;
      next.nextBatterIdx += 1;
    }
  } else if (r < wicketProb + sixProb) {
    next.runs += 6;
    sStat.runs += 6;
    sStat.sixes += 1;
    bStat.runs += 6;
    badge = '6';
    next.commentary.unshift(`${ballTag} • SIX! ${striker.name} hammers ${bowler.name} into the stands!`);
  } else if (r < wicketProb + sixProb + fourProb) {
    next.runs += 4;
    sStat.runs += 4;
    sStat.fours += 1;
    bStat.runs += 4;
    badge = '4';
    next.commentary.unshift(`${ballTag} • FOUR! Crisp boundary by ${striker.name} off ${bowler.name}.`);
  } else if (r < wicketProb + sixProb + fourProb + dotProb) {
    badge = '0';
  } else {
    const runPick = Math.random();
    const runsScored = runPick < 0.72 ? 1 : runPick < 0.94 ? 2 : 3;
    next.runs += runsScored;
    sStat.runs += runsScored;
    bStat.runs += runsScored;
    badge = String(runsScored);
    if (runsScored % 2 === 1) {
      const tmp = next.strikerIdx;
      next.strikerIdx = next.nonStrikerIdx;
      next.nonStrikerIdx = tmp;
    }
  }

  next.batterStats[striker.id] = sStat;
  next.bowlerStats[bowler.id] = bStat;
  next.recentBalls = [badge, ...next.recentBalls].slice(0, 12);
  next.commentary = next.commentary.slice(0, 40);

  // End of over: rotate strike & change bowler
  if (next.balls % next.ballsPerOver === 0 && next.wickets < 10) {
    const tmp = next.strikerIdx;
    next.strikerIdx = next.nonStrikerIdx;
    next.nonStrikerIdx = tmp;
    next.currentBowlerIdx = (next.currentBowlerIdx + 1) % next.bowlers.length;
  }

  return next;
}

export function isInningsDone(inn: InningsState, target?: number): boolean {
  if (inn.wickets >= 10 || inn.balls >= inn.maxBalls) return true;
  if (target !== undefined && inn.runs >= target) return true;
  return false;
}

export function computeMatchResult(
  fixture: TournamentFixture,
  innings1: InningsState,
  innings2: InningsState
): MatchResult {
  let winnerCode: string;
  let loserCode: string;
  let isTie = false;
  let marginText: string;

  if (innings2.runs > innings1.runs) {
    winnerCode = innings2.battingCode;
    loserCode = innings1.battingCode;
    marginText = `${winnerCode} won by ${10 - innings2.wickets} wicket${10 - innings2.wickets === 1 ? '' : 's'}`;
  } else if (innings1.runs > innings2.runs) {
    winnerCode = innings1.battingCode;
    loserCode = innings2.battingCode;
    const diff = innings1.runs - innings2.runs;
    marginText = `${winnerCode} won by ${diff} run${diff === 1 ? '' : 's'}`;
  } else {
    // Super over tie-breaker weighted slightly toward higher remaining wickets
    isTie = false;
    const i1First = Math.random() < 0.5;
    winnerCode = i1First ? innings1.battingCode : innings2.battingCode;
    loserCode = i1First ? innings2.battingCode : innings1.battingCode;
    marginText = `${winnerCode} won via Super Over`;
  }

  // Pick Man of the Match
  const candidates: Array<{ playerId: string; name: string; teamCode: string; score: number; summary: string }> = [];
  const collect = (inn: InningsState) => {
    const winBonus = inn.battingCode === winnerCode ? 15 : 0;
    Object.values(inn.batterStats).forEach((b) => {
      if (b.balls > 0) {
        candidates.push({
          playerId: b.playerId,
          name: b.name,
          teamCode: inn.battingCode,
          score: b.runs * 1.4 + b.sixes * 4 + winBonus,
          summary: `${b.runs} (${b.balls})`,
        });
      }
    });
    const bowlBonus = inn.bowlingCode === winnerCode ? 15 : 0;
    Object.values(inn.bowlerStats).forEach((bw) => {
      if (bw.balls > 0) {
        candidates.push({
          playerId: bw.playerId,
          name: bw.name,
          teamCode: inn.bowlingCode,
          score: bw.wickets * 28 - bw.runs * 0.4 + bowlBonus,
          summary: `${bw.wickets}/${bw.runs} (${formatOvers(bw.balls, inn.ballsPerOver)})`,
        });
      }
    });
  };
  collect(innings1);
  collect(innings2);
  candidates.sort((a, b) => b.score - a.score);
  const motm = candidates[0] ?? {
    playerId: 'motm',
    name: winnerCode,
    teamCode: winnerCode,
    summary: marginText,
  };

  return {
    fixtureId: fixture.id,
    stage: fixture.stage,
    venue: fixture.venue,
    winnerCode,
    loserCode,
    isTie,
    marginText,
    manOfTheMatch: motm,
    innings1,
    innings2,
  };
}

export function simulateMatchInstant(
  fixture: TournamentFixture,
  teams: TeamState[],
  league: LeagueId,
  maxXiOverseas: number
): MatchResult {
  const home = teams.find((t) => t.code === fixture.homeCode)!;
  const away = teams.find((t) => t.code === fixture.awayCode)!;
  const batFirst = Math.random() < 0.5 ? home : away;
  const bowlFirst = batFirst.code === home.code ? away : home;

  let inn1 = createInnings(batFirst, bowlFirst, league, maxXiOverseas);
  while (!isInningsDone(inn1)) {
    inn1 = stepBall(inn1, 'BALANCED', 'BALANCED');
  }

  let inn2 = createInnings(bowlFirst, batFirst, league, maxXiOverseas);
  const target = inn1.runs + 1;
  while (!isInningsDone(inn2, target)) {
    const reqRate = ((target - inn2.runs) / Math.max(1, inn2.maxBalls - inn2.balls)) * inn2.ballsPerOver;
    const strat: BattingStrategy = reqRate > 10.5 ? 'AGGRESSIVE' : reqRate < 6.5 ? 'ANCHOR' : 'BALANCED';
    inn2 = stepBall(inn2, strat, 'BALANCED', target);
  }

  return computeMatchResult(fixture, inn1, inn2);
}

/**
 * Generates a balanced single round-robin league schedule so every franchise faces every other once.
 */
export function generateLeagueSchedule(teams: TeamState[], league: LeagueId): TournamentFixture[] {
  const codes = teams.map((t) => t.code);
  const venues = league === 'HUNDRED' ? HUNDRED_VENUES : IPL_VENUES;
  const fixtures: TournamentFixture[] = [];

  // Circle method round-robin
  const arr = [...codes];
  if (arr.length % 2 === 1) arr.push('BYE');
  const n = arr.length;
  const rounds = n - 1;
  let idCounter = 1;

  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a !== 'BYE' && b !== 'BYE') {
        fixtures.push({
          id: `L-${idCounter++}`,
          round: r + 1,
          stage: 'LEAGUE',
          homeCode: r % 2 === 0 ? a : b,
          awayCode: r % 2 === 0 ? b : a,
          venue: venues[(idCounter + r) % venues.length],
        });
      }
    }
    const last = arr.pop()!;
    arr.splice(1, 0, last);
  }

  return fixtures;
}

export function computeStandings(teams: TeamState[], fixtures: TournamentFixture[]): StandingsRow[] {
  const map = new Map<string, StandingsRow>();
  teams.forEach((t) => {
    map.set(t.code, {
      teamCode: t.code,
      teamName: t.name,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      points: 0,
      runsFor: 0,
      oversFor: 0,
      runsAgainst: 0,
      oversAgainst: 0,
      nrr: 0,
    });
  });

  fixtures
    .filter((f) => f.stage === 'LEAGUE' && f.result)
    .forEach((f) => {
      const res = f.result!;
      const apply = (inn: InningsState, opp: InningsState) => {
        const row = map.get(inn.battingCode);
        if (!row) return;
        const allOut = inn.wickets >= 10;
        const oppAllOut = opp.wickets >= 10;
        const oversBatted = (allOut ? inn.maxBalls : inn.balls) / inn.ballsPerOver;
        const oversBowled = (oppAllOut ? opp.maxBalls : opp.balls) / opp.ballsPerOver;
        row.played += 1;
        row.runsFor += inn.runs;
        row.oversFor += oversBatted;
        row.runsAgainst += opp.runs;
        row.oversAgainst += oversBowled;
        if (res.winnerCode === inn.battingCode) {
          row.won += 1;
          row.points += 2;
        } else {
          row.lost += 1;
        }
      };
      apply(res.innings1, res.innings2);
      apply(res.innings2, res.innings1);
    });

  const rows = Array.from(map.values()).map((r) => {
    const forRate = r.oversFor > 0 ? r.runsFor / r.oversFor : 0;
    const againstRate = r.oversAgainst > 0 ? r.runsAgainst / r.oversAgainst : 0;
    return {
      ...r,
      nrr: Number((forRate - againstRate).toFixed(3)),
    };
  });

  rows.sort((a, b) => b.points - a.points || b.nrr - a.nrr || b.won - a.won);
  return rows;
}

export function getTournamentLeaders(fixtures: TournamentFixture[]) {
  const batters = new Map<string, { playerId: string; name: string; teamCode: string; runs: number; balls: number }>();
  const bowlers = new Map<string, { playerId: string; name: string; teamCode: string; wickets: number; runs: number }>();

  fixtures.forEach((f) => {
    if (!f.result) return;
    [f.result.innings1, f.result.innings2].forEach((inn) => {
      Object.values(inn.batterStats).forEach((b) => {
        if (b.balls === 0 || b.playerId.includes('-res-')) return;
        const cur = batters.get(b.playerId) ?? {
          playerId: b.playerId,
          name: b.name,
          teamCode: inn.battingCode,
          runs: 0,
          balls: 0,
        };
        cur.runs += b.runs;
        cur.balls += b.balls;
        batters.set(b.playerId, cur);
      });
      Object.values(inn.bowlerStats).forEach((bw) => {
        if (bw.balls === 0 || bw.playerId.includes('-res-')) return;
        const cur = bowlers.get(bw.playerId) ?? {
          playerId: bw.playerId,
          name: bw.name,
          teamCode: inn.bowlingCode,
          wickets: 0,
          runs: 0,
        };
        cur.wickets += bw.wickets;
        cur.runs += bw.runs;
        bowlers.set(bw.playerId, cur);
      });
    });
  });

  const orangeCap = Array.from(batters.values()).sort((a, b) => b.runs - a.runs).slice(0, 5);
  const purpleCap = Array.from(bowlers.values()).sort((a, b) => b.wickets - a.wickets || a.runs - b.runs).slice(0, 5);

  return { orangeCap, purpleCap };
}
