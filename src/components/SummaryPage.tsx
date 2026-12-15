import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  CheckCircle2,
  Download,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { CompletedAuctionRecord, RosterPlayer, TeamState } from '../types';
import { getModeConfig } from '../data/modes';
import { ALL_PLAYERS } from '../data/players';
import { autoPickPlayingXI, evaluateSquad, getOverseasCount } from '../engine/aiEngine';
import { formatCurrency } from '../utils/currency';
import { exportSquadCardPNG } from '../utils/cardExport';
import { TeamCrest } from './TeamCrest';
import { PlayerAvatar } from './PlayerAvatar';

interface SummaryPageProps {
  record: CompletedAuctionRecord;
  onUpdateTeams: (nextTeams: TeamState[]) => void;
  onOpenTrade: () => void;
  onPlayTournament: () => void;
  onBackToHub: () => void;
}

export const SummaryPage: React.FC<SummaryPageProps> = ({
  record,
  onUpdateTeams,
  onOpenTrade,
  onPlayTournament,
  onBackToHub,
}) => {
  const [tab, setTab] = useState<'SQUADS' | 'EXPENSIVE' | 'RATINGS'>('RATINGS');
  const [selectedTeamCode, setSelectedTeamCode] = useState<string>(record.userTeamCode);

  const mode = getModeConfig(record.modeId);

  const evaluations = useMemo(() => {
    return record.teams
      .map((t) => ({
        team: t,
        eval: evaluateSquad(t, mode),
      }))
      .sort((a, b) => b.eval.overall - a.eval.overall);
  }, [record.teams, mode]);

  const scoutWinner = evaluations[0];
  const selectedTeam =
    record.teams.find((t) => t.code === selectedTeamCode) ?? record.teams[0];
  const selectedEval = evaluations.find((e) => e.team.code === selectedTeam.code)?.eval;

  const currentXiIds = useMemo(() => {
    if (selectedTeam.playingXiIds && selectedTeam.playingXiIds.length > 0) {
      return selectedTeam.playingXiIds;
    }
    return autoPickPlayingXI(selectedTeam.roster, mode.maxXiOverseas);
  }, [selectedTeam, mode.maxXiOverseas]);

  const toggleXiPlayer = (player: RosterPlayer) => {
    const inXi = currentXiIds.includes(player.id);
    let nextIds: string[];
    if (inXi) {
      nextIds = currentXiIds.filter((id) => id !== player.id);
    } else {
      if (currentXiIds.length >= 11) return;
      const currentOsInXi = selectedTeam.roster.filter(
        (p) => currentXiIds.includes(p.id) && p.isOverseas
      ).length;
      if (player.isOverseas && currentOsInXi >= mode.maxXiOverseas) return;
      nextIds = [...currentXiIds, player.id];
    }

    const updatedTeams = record.teams.map((t) =>
      t.code === selectedTeam.code ? { ...t, playingXiIds: nextIds } : t
    );
    onUpdateTeams(updatedTeams);
  };

  const xiOsCount = selectedTeam.roster.filter(
    (p) => currentXiIds.includes(p.id) && p.isOverseas
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      {/* Header Banner */}
      <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-black uppercase">
              Auction Complete
            </span>
            <span className="text-xs text-slate-400 font-mono">Room {record.roomCode}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-white">
            {record.modeName} — Post-Auction Report
          </h1>
          <p className="text-xs text-slate-400">
            AI Scout Winner:{' '}
            <span className="text-emerald-400 font-bold">
              {scoutWinner.team.name} ({scoutWinner.eval.overall}/100)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onPlayTournament}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-lg shadow-amber-500/20"
          >
            <Trophy className="w-3.5 h-3.5" />
            Play Matches &amp; Win Trophy
          </button>
          <button
            onClick={onOpenTrade}
            className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 text-amber-300 text-xs font-bold flex items-center gap-1.5"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Post-Auction Trade
          </button>
          <button
            onClick={() =>
              exportSquadCardPNG(selectedTeam, selectedEval?.overall ?? 75)
            }
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export {selectedTeam.code} Card
          </button>
          <button
            onClick={onBackToHub}
            className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-600 text-xs font-bold text-white flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Hub
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        {(
          [
            { id: 'RATINGS', label: 'Squad Ratings & AI Scout', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'SQUADS', label: 'Team Squads & Playing XI', icon: <Users className="w-3.5 h-3.5" /> },
            { id: 'EXPENSIVE', label: 'Top Expensive', icon: <Award className="w-3.5 h-3.5" /> },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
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

      {/* SQUAD RATINGS TAB */}
      {tab === 'RATINGS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {evaluations.map(({ team, eval: ev }, index) => (
            <div
              key={team.code}
              className={`p-5 rounded-2xl border space-y-4 ${
                index === 0
                  ? 'bg-gradient-to-br from-amber-500/15 to-[#0D1424] border-amber-500/50'
                  : 'bg-theme-surface border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <TeamCrest code={team.code} size="md" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white">{team.name}</span>
                      {index === 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center gap-1">
                          <Trophy className="w-3 h-3" /> AI SCOUT WINNER
                        </span>
                      )}
                      {team.code === record.userTeamCode && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      GM: {team.managerName} • Squad {team.roster.length} • Left:{' '}
                      {formatCurrency(team.purse, mode.league)}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 whitespace-nowrap">
                  <div className="font-display text-4xl font-black text-amber-400 tabular-nums leading-none">
                    {ev.overall}
                  </div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase">Scout / 100</div>
                </div>
              </div>

              {/* Metric Bars */}
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                {[
                  { label: 'Batting', val: ev.batting },
                  { label: 'Pace', val: ev.pace },
                  { label: 'Spin', val: ev.spin },
                  { label: 'All-Round', val: ev.allRounders },
                  { label: 'Keeping', val: ev.wicketKeeping },
                  { label: 'Purse Eff.', val: ev.purseEfficiency },
                ].map((m) => (
                  <div key={m.label} className="p-2 rounded-lg bg-[#0B0E12] border border-slate-800/80">
                    <div className="flex justify-between text-slate-400">
                      <span>{m.label}</span>
                      <span className="text-white font-bold tabular-nums">{m.val}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 rounded-full"
                        style={{ width: `${m.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-xs space-y-1 pt-2 border-t border-slate-800">
                <div className="font-semibold text-white">{ev.verdict}</div>
                <div className="text-emerald-400 text-[11px]">+ {ev.strengths[0]}</div>
                <div className="text-amber-400 text-[11px]">• {ev.gaps[0]}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TEAM SQUADS & PLAYING XI TAB */}
      {tab === 'SQUADS' && (
        <div className="space-y-4">
          {/* Team Selector */}
          <div className="flex flex-wrap gap-2">
            {record.teams.map((t) => (
              <button
                key={t.code}
                onClick={() => setSelectedTeamCode(t.code)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition-colors ${
                  selectedTeam.code === t.code
                    ? 'bg-emerald-500/15 border-emerald-500 text-white'
                    : 'bg-[#101418] border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <TeamCrest code={t.code} size="xs" />
                <span>{t.code}</span>
                <span className="text-[10px] text-slate-400">({t.roster.length})</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Full Roster */}
            <div className="lg:col-span-7 bg-[#101418] border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-white">
                    {selectedTeam.name} Full Squad ({selectedTeam.roster.length}/{mode.maxSquad})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Click any player to toggle into your Playing XI ({currentXiIds.length}/11) • Overseas in squad: {getOverseasCount(selectedTeam.roster)}/{mode.maxOverseas}
                  </p>
                </div>
                <span className="text-xs font-black text-emerald-400 tabular-nums">
                  Left: {formatCurrency(selectedTeam.purse, mode.league)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[500px] overflow-y-auto pr-1">
                {selectedTeam.roster.map((p) => {
                  const inXi = currentXiIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => toggleXiPlayer(p)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                        inXi
                          ? 'bg-emerald-500/10 border-emerald-500/50'
                          : 'bg-[#0B0E12] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar id={p.id} name={p.name} countryCode={p.countryCode} size="xs" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">{p.name}</span>
                            {p.isOverseas && (
                              <span className="text-[9px] px-1 rounded bg-sky-500/15 text-sky-400 font-bold">
                                OS
                              </span>
                            )}
                            {inXi && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {p.role} • OVR {p.rating} • {p.acquiredVia}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-emerald-400 tabular-nums shrink-0">
                        {formatCurrency(p.soldPrice, mode.league)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Playing XI Card */}
            <div className="lg:col-span-5 bg-[#101418] border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="font-display text-xl font-black uppercase text-white">
                    Playing XI Builder
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {currentXiIds.length}/11 Selected • Overseas {xiOsCount}/{mode.maxXiOverseas}
                  </p>
                </div>
                <button
                  onClick={() => {
                    const auto = autoPickPlayingXI(selectedTeam.roster, mode.maxXiOverseas);
                    onUpdateTeams(
                      record.teams.map((t) =>
                        t.code === selectedTeam.code ? { ...t, playingXiIds: auto } : t
                      )
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-bold text-emerald-400"
                >
                  Auto-Pick XI
                </button>
              </div>

              <div className="space-y-1.5">
                {selectedTeam.roster
                  .filter((p) => currentXiIds.includes(p.id))
                  .map((p, idx) => (
                    <div
                      key={p.id}
                      className="px-3 py-2 rounded-lg bg-[#0B0E12] border border-slate-800 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-amber-400 font-bold w-5">
                          {idx + 1}.
                        </span>
                        <PlayerAvatar id={p.id} name={p.name} countryCode={p.countryCode} size="xs" />
                        <span className="font-bold text-white">{p.name}</span>
                        {p.isOverseas && (
                          <span className="text-[9px] px-1 rounded bg-sky-500/15 text-sky-400 font-bold">
                            OS
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">{p.role}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOP EXPENSIVE TAB */}
      {tab === 'EXPENSIVE' && (
        <div className="bg-theme-surface border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2">
          {record.topBuys.slice(0, 15).map((b, idx) => {
            const pObj = ALL_PLAYERS.find((p) => p.name === b.playerName);
            return (
              <div
                key={`${b.playerName}-${idx}`}
                className="p-3 rounded-xl bg-theme-elevated border border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-black text-amber-400 w-6 text-center">
                    #{idx + 1}
                  </span>
                  <TeamCrest code={b.teamCode} size="sm" />
                  <PlayerAvatar
                    id={pObj?.id ?? b.playerName}
                    name={b.playerName}
                    countryCode={pObj?.countryCode ?? 'IN'}
                    size="sm"
                  />
                  <div>
                    <div className="text-xs font-bold text-white">{b.playerName}</div>
                    <div className="text-[11px] text-slate-400">
                      {b.role} • {b.country} • Signed by {b.teamCode}
                    </div>
                  </div>
                </div>
                <div className="text-sm font-black text-amber-400 tabular-nums">
                  {formatCurrency(b.price, mode.league)}
                </div>
              </div>
            );
          })}
          {record.topBuys.length === 0 && (
            <div className="text-center py-10 text-xs text-slate-500">
              No auction signings recorded in this session.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
