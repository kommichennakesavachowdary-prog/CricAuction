import {
  AuctionModeConfig,
  Player,
  PlayerRole,
  RosterPlayer,
  SquadEvaluation,
  TeamState,
} from '../types';
import { getBidIncrement } from '../utils/currency';

export function getRoleCounts(roster: RosterPlayer[]): Record<PlayerRole, number> {
  return roster.reduce(
    (acc, p) => {
      acc[p.role] = (acc[p.role] || 0) + 1;
      return acc;
    },
    { Batsman: 0, 'Wicket-Keeper': 0, 'All-Rounder': 0, Bowler: 0 } as Record<PlayerRole, number>
  );
}

export function getOverseasCount(roster: RosterPlayer[]): number {
  return roster.filter((p) => p.isOverseas).length;
}

/**
 * Reserves minimum base price for remaining required squad slots so AI bots
 * (and human validation) never lock themselves out of reaching minSquad.
 */
export function getMaxAllowedBid(team: TeamState, mode: AuctionModeConfig): number {
  if (team.roster.length >= mode.maxSquad) return 0;
  const remainingRequired = Math.max(0, mode.minSquad - team.roster.length - 1);
  const reserve = remainingRequired * mode.minBasePrice;
  return Math.max(0, team.purse - reserve);
}

export function canTeamBid(
  team: TeamState,
  player: Player,
  requiredAmount: number,
  mode: AuctionModeConfig
): { ok: boolean; reason?: string } {
  if (team.roster.length >= mode.maxSquad) {
    return { ok: false, reason: 'Squad full' };
  }
  if (player.isOverseas && getOverseasCount(team.roster) >= mode.maxOverseas) {
    return { ok: false, reason: 'Overseas cap reached' };
  }
  const maxBid = getMaxAllowedBid(team, mode);
  if (requiredAmount > maxBid) {
    return { ok: false, reason: 'Must reserve purse for minimum squad slots' };
  }
  return { ok: true };
}

/**
 * Tier- and role-aware AI valuation with archetype preferences and clutch variance.
 */
export function computeAiMaxValuation(
  team: TeamState,
  player: Player,
  mode: AuctionModeConfig
): number {
  const maxAllowed = getMaxAllowedBid(team, mode);
  if (maxAllowed < player.basePrice) return 0;
  if (player.isOverseas && getOverseasCount(team.roster) >= mode.maxOverseas) return 0;
  if (team.roster.length >= mode.maxSquad) return 0;

  const scale = mode.salaryCap / 12000; // 1.0 for ₹120 Cr IPL, ~0.17 for £2.05M Hundred
  const roleCounts = getRoleCounts(team.roster);

  // Base intrinsic value from player rating (exponential curve for elite 92+ stars)
  let baseTarget: number;
  if (player.rating >= 96) baseTarget = 1750;
  else if (player.rating >= 93) baseTarget = 1350;
  else if (player.rating >= 90) baseTarget = 1020;
  else if (player.rating >= 87) baseTarget = 680;
  else if (player.rating >= 84) baseTarget = 400;
  else baseTarget = 220;

  let value = baseTarget * scale;

  // Role need multiplier
  const targetByRole: Record<PlayerRole, number> = {
    Batsman: Math.max(3, Math.round(mode.maxSquad * 0.32)),
    'All-Rounder': Math.max(2, Math.round(mode.maxSquad * 0.22)),
    'Wicket-Keeper': Math.max(1, Math.round(mode.maxSquad * 0.14)),
    Bowler: Math.max(3, Math.round(mode.maxSquad * 0.32)),
  };

  const currentRoleCount = roleCounts[player.role] || 0;
  const targetRoleCount = targetByRole[player.role];
  if (currentRoleCount === 0) {
    value *= 1.24;
  } else if (currentRoleCount < targetRoleCount) {
    value *= 1.06;
  } else {
    value *= 0.62;
  }

  // Franchise archetype bias
  if (team.archetype === 'AGGRESSIVE_SPINE' && player.rating >= 92) {
    value *= 1.15;
  } else if (team.archetype === 'SPIN_CONTROL' && player.role === 'Bowler' && player.set === 'SP1') {
    value *= 1.18;
  } else if (team.archetype === 'PACE_FIREPOWER' && player.role === 'Bowler' && player.set === 'FA1') {
    value *= 1.18;
  } else if (team.archetype === 'BALANCED_SPREAD' && player.rating >= 93) {
    value *= 0.92;
  }

  // Deterministic pseudo-random variance per team+player so AI doesn't behave identically every tick
  const hash = (team.code.charCodeAt(0) * 31 + player.id.charCodeAt(player.id.length - 1) * 17) % 25;
  const variance = 0.88 + hash * 0.01; // 0.88x to 1.12x
  value *= variance;

  // Urgency boost if team still needs slots late in the auction
  if (team.roster.length < mode.minSquad && team.purse > maxAllowed * 0.4) {
    value = Math.max(value, player.basePrice * 1.35);
  }

  return Math.min(maxAllowed, Math.max(player.basePrice, Math.round(value)));
}

/**
 * Picks an AI team willing to place the next bid on the active player.
 */
export function pickAiBidder(
  teams: TeamState[],
  player: Player,
  currentBid: number,
  highestBidder: string | null,
  mode: AuctionModeConfig
): { teamCode: string; nextBid: number } | null {
  const nextBid = highestBidder === null ? player.basePrice : currentBid + getBidIncrement(currentBid, mode.league);

  const candidates = teams
    .filter((t) => !t.isHuman && !t.passedCurrent && t.code !== highestBidder)
    .map((t) => ({
      team: t,
      valuation: computeAiMaxValuation(t, player, mode),
      check: canTeamBid(t, player, nextBid, mode),
    }))
    .filter((item) => item.check.ok && item.valuation >= nextBid);

  if (candidates.length === 0) return null;

  // Weight toward the team with the highest valuation surplus
  candidates.sort((a, b) => b.valuation - a.valuation);
  const topPool = candidates.slice(0, Math.min(3, candidates.length));
  const chosen = topPool[Math.floor(Math.random() * topPool.length)];
  return { teamCode: chosen.team.code, nextBid };
}

/**
 * Simulates the rest of the auction instantly for Solo Fast Forward mode.
 */
export function simulateRemainingAuction(
  teamsInput: TeamState[],
  remainingQueue: Player[],
  mode: AuctionModeConfig
): {
  teams: TeamState[];
  soldPlayers: Array<{ player: Player; teamCode: string; price: number }>;
  unsoldPlayers: Player[];
} {
  const teams: TeamState[] = teamsInput.map((t) => ({
    ...t,
    roster: [...t.roster],
    passedCurrent: false,
  }));
  const soldPlayers: Array<{ player: Player; teamCode: string; price: number }> = [];
  const unsoldPlayers: Player[] = [];

  // Run through players in queue
  for (const player of remainingQueue) {
    const bids = teams
      .map((t) => ({
        team: t,
        maxVal: computeAiMaxValuation(t, player, mode),
      }))
      .filter((x) => canTeamBid(x.team, player, player.basePrice, mode).ok && x.maxVal >= player.basePrice)
      .sort((a, b) => b.maxVal - a.maxVal);

    if (bids.length === 0) {
      unsoldPlayers.push(player);
      continue;
    }

    const winner = bids[0];
    const runnerUpPrice = bids[1] ? Math.min(winner.maxVal, bids[1].maxVal + getBidIncrement(bids[1].maxVal, mode.league)) : player.basePrice;
    const rawPrice = Math.max(player.basePrice, Math.min(winner.maxVal, runnerUpPrice));
    const inc = getBidIncrement(rawPrice, mode.league);
    const finalPrice = Math.min(
      getMaxAllowedBid(winner.team, mode),
      Math.max(player.basePrice, Math.round(rawPrice / inc) * inc)
    );

    if (!canTeamBid(winner.team, player, finalPrice, mode).ok) {
      unsoldPlayers.push(player);
      continue;
    }

    winner.team.purse -= finalPrice;
    winner.team.roster.push({
      ...player,
      soldPrice: finalPrice,
      acquiredVia: 'AUCTION',
    });
    soldPlayers.push({ player, teamCode: winner.team.code, price: finalPrice });
  }

  // Ensure AI/teams reach minimum squad with affordable unsold players if any still remain
  for (const player of [...unsoldPlayers]) {
    const needy = teams
      .filter((t) => t.roster.length < mode.minSquad && canTeamBid(t, player, player.basePrice, mode).ok)
      .sort((a, b) => a.roster.length - b.roster.length);

    if (needy.length > 0) {
      const target = needy[0];
      target.purse -= player.basePrice;
      target.roster.push({
        ...player,
        soldPrice: player.basePrice,
        acquiredVia: 'AUCTION',
      });
      soldPlayers.push({ player, teamCode: target.code, price: player.basePrice });
      const idx = unsoldPlayers.findIndex((p) => p.id === player.id);
      if (idx !== -1) unsoldPlayers.splice(idx, 1);
    }
  }

  return { teams, soldPlayers, unsoldPlayers };
}

/**
 * Evaluates a completed franchise squad on a 0-100 AI Scout rubric.
 */
export function evaluateSquad(team: TeamState, mode: AuctionModeConfig): SquadEvaluation {
  const roster = team.roster;
  const counts = getRoleCounts(roster);

  const batters = roster.filter((p) => p.role === 'Batsman' || p.role === 'Wicket-Keeper');
  const keepers = roster.filter((p) => p.role === 'Wicket-Keeper');
  const allRounders = roster.filter((p) => p.role === 'All-Rounder');
  const bowlers = roster.filter((p) => p.role === 'Bowler');
  const pacers = bowlers.filter((p) => p.set === 'FA1' || p.set === 'UBW1' || p.note.toLowerCase().includes('pace') || p.note.toLowerCase().includes('swing') || p.note.toLowerCase().includes('yorker'));
  const spinners = bowlers.filter((p) => p.set === 'SP1' || p.note.toLowerCase().includes('spin'));

  const avgRating = (list: RosterPlayer[]) =>
    list.length === 0 ? 55 : list.reduce((s, p) => s + p.rating, 0) / list.length;

  const batting = Math.min(99, Math.round(avgRating(batters) * 0.72 + Math.min(6, batters.length) * 4.5));
  const pace = Math.min(99, Math.round(avgRating(pacers.length ? pacers : bowlers) * 0.68 + Math.min(5, pacers.length || bowlers.length) * 6));
  const spin = Math.min(99, Math.round(avgRating(spinners.length ? spinners : allRounders) * 0.65 + Math.min(4, spinners.length + allRounders.length * 0.5) * 7.5));
  const allRoundersScore = Math.min(99, Math.round(avgRating(allRounders) * 0.68 + Math.min(4, allRounders.length) * 7.5));
  const wicketKeeping = keepers.length === 0 ? 40 : Math.min(98, Math.round(avgRating(keepers) * 0.8 + Math.min(3, keepers.length) * 6));

  const sizePenalty = roster.length < mode.minSquad ? (mode.minSquad - roster.length) * 4 : 0;
  const spentRatio = (team.initialPurse - team.purse) / Math.max(1, team.initialPurse);
  const purseEfficiency = Math.min(96, Math.max(55, Math.round(70 + spentRatio * 24 - sizePenalty * 0.5)));

  const rawOverall =
    batting * 0.25 +
    pace * 0.22 +
    spin * 0.16 +
    allRoundersScore * 0.17 +
    wicketKeeping * 0.1 +
    purseEfficiency * 0.1 -
    sizePenalty;

  const overall = Math.max(35, Math.min(99, Math.round(rawOverall)));

  const strengths: string[] = [];
  const gaps: string[] = [];

  if (batting >= 86) strengths.push('Explosive top & middle-order batting firepower');
  else if (counts.Batsman < 4) gaps.push('Needs specialist top-order batting depth');

  if (pace >= 85) strengths.push('Lethal new-ball & death-overs pace attack');
  else if (pacers.length < 2) gaps.push('Thin specialist pace bowling options');

  if (spin >= 84) strengths.push('Controlling middle-overs spin unit');
  else if (spinners.length === 0) gaps.push('Missing frontline wrist/finger spinner');

  if (allRounders.length >= 3) strengths.push('Deep all-rounder balance for flexible XI combinations');
  else if (allRounders.length <= 1) gaps.push('Limited multi-skill all-rounder cover');

  if (keepers.length >= 2) strengths.push('Reliable primary & backup wicket-keeping depth');
  else if (keepers.length === 0) gaps.push('No specialist wicket-keeper signed');

  if (roster.length < mode.minSquad) gaps.push(`Under minimum squad size (${roster.length}/${mode.minSquad})`);

  if (strengths.length === 0) strengths.push('Balanced salary distribution across core roles');
  if (gaps.length === 0) gaps.push('No glaring roster weaknesses — championship-ready');

  const verdict =
    overall >= 88
      ? 'Title Contender — Elite XI balance and star power.'
      : overall >= 79
      ? 'Playoff Threat — Competitive core with strong match-winners.'
      : 'Rebuilding Core — Solid value buys with room to optimize via trades.';

  return {
    teamCode: team.code,
    overall,
    batting,
    pace,
    spin,
    allRounders: allRoundersScore,
    wicketKeeping,
    purseEfficiency,
    strengths,
    gaps,
    verdict,
  };
}

/**
 * Auto-picks an optimal Playing XI respecting maxXiOverseas.
 */
export function autoPickPlayingXI(roster: RosterPlayer[], maxXiOverseas: number): string[] {
  const sorted = [...roster].sort((a, b) => b.rating - a.rating);
  const xi: RosterPlayer[] = [];
  let overseas = 0;

  // Ensure at least 1 WK if available
  const bestWk = sorted.find((p) => p.role === 'Wicket-Keeper');
  if (bestWk && (!bestWk.isOverseas || overseas < maxXiOverseas)) {
    xi.push(bestWk);
    if (bestWk.isOverseas) overseas++;
  }

  for (const p of sorted) {
    if (xi.length >= 11) break;
    if (xi.some((x) => x.id === p.id)) continue;
    if (p.isOverseas && overseas >= maxXiOverseas) continue;
    xi.push(p);
    if (p.isOverseas) overseas++;
  }

  return xi.map((p) => p.id);
}
