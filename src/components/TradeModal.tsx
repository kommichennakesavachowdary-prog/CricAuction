import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Coins, ShieldAlert, X } from 'lucide-react';
import { AuctionModeConfig, RosterPlayer, TeamState } from '../types';
import { formatCurrency } from '../utils/currency';
import { getOverseasCount } from '../engine/aiEngine';
import { TeamCrest } from './TeamCrest';
import { PlayerAvatar } from './PlayerAvatar';

interface TradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  teams: TeamState[];
  userTeamCode: string;
  mode: AuctionModeConfig;
  onExecuteTrade: (
    partnerCode: string,
    outgoingPlayer: RosterPlayer | null,
    incomingPlayer: RosterPlayer
  ) => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  isOpen,
  onClose,
  teams,
  userTeamCode,
  mode,
  onExecuteTrade,
}) => {
  const userTeam = teams.find((t) => t.code === userTeamCode);
  const partners = useMemo(() => teams.filter((t) => t.code !== userTeamCode), [teams, userTeamCode]);
  const [partnerCode, setPartnerCode] = useState<string>(partners[0]?.code ?? '');
  const [tradeType, setTradeType] = useState<'SWAP' | 'ALL_CASH'>('SWAP');
  const [outgoingId, setOutgoingId] = useState<string>('');
  const [incomingId, setIncomingId] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const partnerTeam = partners.find((t) => t.code === partnerCode) ?? partners[0] ?? null;
  const outgoingPlayer = userTeam?.roster.find((p) => p.id === outgoingId) ?? null;
  const incomingPlayer = partnerTeam?.roster.find((p) => p.id === incomingId) ?? null;

  const evaluation = useMemo(() => {
    if (!userTeam || !partnerTeam) return { valid: false, reason: 'Select a franchise.' };
    if (!incomingPlayer) return { valid: false, reason: 'Select a target player to acquire.' };
    if (tradeType === 'SWAP' && !outgoingPlayer) {
      return { valid: false, reason: 'Select one of your players to swap.' };
    }

    const userOverseasAfter =
      getOverseasCount(userTeam.roster) -
      (tradeType === 'SWAP' && outgoingPlayer?.isOverseas ? 1 : 0) +
      (incomingPlayer.isOverseas ? 1 : 0);

    const partnerOverseasAfter =
      getOverseasCount(partnerTeam.roster) +
      (tradeType === 'SWAP' && outgoingPlayer?.isOverseas ? 1 : 0) -
      (incomingPlayer.isOverseas ? 1 : 0);

    if (userOverseasAfter > mode.maxOverseas) {
      return { valid: false, reason: `Your overseas count would exceed ${mode.maxOverseas}.` };
    }
    if (partnerOverseasAfter > mode.maxOverseas) {
      return { valid: false, reason: `${partnerTeam.code} overseas count would exceed ${mode.maxOverseas}.` };
    }

    const netCostForUser =
      tradeType === 'ALL_CASH'
        ? incomingPlayer.soldPrice
        : incomingPlayer.soldPrice - (outgoingPlayer?.soldPrice ?? 0);

    if (userTeam.purse - netCostForUser < 0) {
      return { valid: false, reason: 'Insufficient purse for this trade.' };
    }
    if (partnerTeam.purse + netCostForUser < 0) {
      return { valid: false, reason: `${partnerTeam.code} lacks purse to absorb salary delta.` };
    }

    if (tradeType === 'ALL_CASH' && userTeam.roster.length + 1 > mode.maxSquad) {
      return { valid: false, reason: `Your squad is already at ${mode.maxSquad} players.` };
    }

    // AI GM evaluation if trading with a bot
    if (!partnerTeam.isHuman) {
      if (tradeType === 'ALL_CASH') {
        if (partnerTeam.roster.length <= 2) {
          return { valid: false, reason: `${partnerTeam.code} won't sell with a thin roster.` };
        }
        if (incomingPlayer.rating >= 94) {
          return {
            valid: false,
            reason: `${partnerTeam.managerName} refuses to sell franchise cornerstone ${incomingPlayer.name} for cash only.`,
          };
        }
      } else if (outgoingPlayer) {
        const ratingDiff = incomingPlayer.rating - outgoingPlayer.rating;
        if (ratingDiff > 5 && outgoingPlayer.soldPrice >= incomingPlayer.soldPrice) {
          return {
            valid: false,
            reason: `${partnerTeam.managerName} declined: ${outgoingPlayer.name} (${outgoingPlayer.rating}) is rated too far below ${incomingPlayer.name} (${incomingPlayer.rating}).`,
          };
        }
      }
    }

    return {
      valid: true,
      netCostForUser,
      userPurseAfter: userTeam.purse - netCostForUser,
      partnerPurseAfter: partnerTeam.purse + netCostForUser,
    };
  }, [incomingPlayer, outgoingPlayer, tradeType, userTeam, partnerTeam, mode]);

  if (!isOpen || !userTeam || !partnerTeam) return null;

  const handleConfirm = () => {
    if (!evaluation.valid || !incomingPlayer) {
      setStatusMsg({ ok: false, text: evaluation.reason ?? 'Invalid trade' });
      return;
    }
    onExecuteTrade(partnerTeam.code, tradeType === 'SWAP' ? outgoingPlayer : null, incomingPlayer);
    setStatusMsg({
      ok: true,
      text:
        tradeType === 'SWAP' && outgoingPlayer
          ? `Trade completed! Acquired ${incomingPlayer.name} for ${outgoingPlayer.name}.`
          : `All-Cash deal completed! Signed ${incomingPlayer.name} from ${partnerTeam.code}.`,
    });
    setIncomingId('');
    setOutgoingId('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#101418] border border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-black text-white uppercase leading-none">
                Trade Window
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Propose All-Cash buyouts or Player-Swap deals with live salary cap validation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls */}
        <div className="px-5 py-3 bg-[#0B0E12] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setTradeType('SWAP');
                setStatusMsg(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border ${
                tradeType === 'SWAP'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Player Swap
            </button>
            <button
              onClick={() => {
                setTradeType('ALL_CASH');
                setOutgoingId('');
                setStatusMsg(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border ${
                tradeType === 'ALL_CASH'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              All-Cash Trade
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-semibold">Partner Franchise:</span>
            <select
              value={partnerTeam.code}
              onChange={(e) => {
                setPartnerCode(e.target.value);
                setIncomingId('');
                setStatusMsg(null);
              }}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
            >
              {partners.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} — {p.name} ({formatCurrency(p.purse, mode.league)})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Rosters Side-by-Side */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* User Team */}
          <div className="bg-[#0B0E12] border border-slate-800 rounded-xl p-3.5 flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <TeamCrest code={userTeam.code} size="sm" />
                <div>
                  <div className="text-sm font-bold text-white">{userTeam.name} (You)</div>
                  <div className="text-[11px] text-slate-400">
                    Purse: <span className="text-emerald-400 font-bold tabular-nums">{formatCurrency(userTeam.purse, mode.league)}</span> • Squad {userTeam.roster.length}/{mode.maxSquad}
                  </div>
                </div>
              </div>
              {tradeType === 'ALL_CASH' && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  Cash Offer
                </span>
              )}
            </div>

            {userTeam.roster.length === 0 ? (
              <div className="text-xs text-slate-500 py-8 text-center">
                No players on roster yet. Switch to All-Cash or draft players first.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {userTeam.roster.map((p) => {
                  const selected = outgoingId === p.id && tradeType === 'SWAP';
                  return (
                    <button
                      key={p.id}
                      disabled={tradeType === 'ALL_CASH'}
                      onClick={() => setOutgoingId(selected ? '' : p.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                        tradeType === 'ALL_CASH'
                          ? 'bg-slate-900/40 border-slate-800/60 opacity-60 cursor-not-allowed'
                          : selected
                          ? 'bg-amber-500/15 border-amber-500/60'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar id={p.id} name={p.name} countryCode={p.countryCode} size="xs" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">{p.name}</span>
                          {p.isOverseas && (
                            <span className="text-[9px] px-1 py-0.5 rounded bg-sky-500/15 text-sky-400 font-bold">
                              OS
                            </span>
                          )}
                          {p.acquiredVia !== 'AUCTION' && (
                            <span className="text-[9px] px-1 py-0.5 rounded bg-purple-500/15 text-purple-300 font-bold">
                              {p.acquiredVia}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {p.role} • OVR {p.rating} •{' '}
                          {p.role === 'Bowler'
                            ? `${p.stats.wickets}W / ${p.stats.econ}E`
                            : `${p.stats.runs}R / ${p.stats.sr}SR`}
                        </div>
                        </div>
                      </div>
                      <div className="text-xs font-bold text-emerald-400 tabular-nums shrink-0">
                        {formatCurrency(p.soldPrice, mode.league)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Partner Team */}
          <div className="bg-[#0B0E12] border border-slate-800 rounded-xl p-3.5 flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <TeamCrest code={partnerTeam.code} size="sm" />
                <div>
                  <div className="text-sm font-bold text-white">{partnerTeam.name}</div>
                  <div className="text-[11px] text-slate-400">
                    Purse: <span className="text-emerald-400 font-bold tabular-nums">{formatCurrency(partnerTeam.purse, mode.league)}</span> • Squad {partnerTeam.roster.length}/{mode.maxSquad}
                  </div>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                GM: {partnerTeam.managerName}
              </span>
            </div>

            {partnerTeam.roster.length === 0 ? (
              <div className="text-xs text-slate-500 py-8 text-center">
                {partnerTeam.code} has no players available to trade yet.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                {partnerTeam.roster.map((p) => {
                  const selected = incomingId === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setIncomingId(selected ? '' : p.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-emerald-500/15 border-emerald-500/60'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar id={p.id} name={p.name} countryCode={p.countryCode} size="xs" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-white truncate">{p.name}</span>
                          {p.isOverseas && (
                            <span className="text-[9px] px-1 py-0.5 rounded bg-sky-500/15 text-sky-400 font-bold">
                              OS
                            </span>
                          )}
                          {p.acquiredVia !== 'AUCTION' && (
                            <span className="text-[9px] px-1 py-0.5 rounded bg-purple-500/15 text-purple-300 font-bold">
                              {p.acquiredVia}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {p.role} • OVR {p.rating} •{' '}
                          {p.role === 'Bowler'
                            ? `${p.stats.wickets}W / ${p.stats.econ}E`
                            : `${p.stats.runs}R / ${p.stats.sr}SR`}
                        </div>
                        </div>
                      </div>
                      <div className="text-xs font-bold text-emerald-400 tabular-nums shrink-0">
                        {formatCurrency(p.soldPrice, mode.league)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Summary */}
        <div className="px-5 py-4 border-t border-slate-800 bg-[#0B0E12] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs space-y-1">
            {statusMsg && (
              <div
                className={`font-semibold flex items-center gap-1.5 ${
                  statusMsg.ok ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {statusMsg.ok ? <Check className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                <span>{statusMsg.text}</span>
              </div>
            )}
            {evaluation.valid && incomingPlayer ? (
              <div className="text-slate-300">
                Salary Impact:{' '}
                <span className="font-bold text-emerald-400 tabular-nums">
                  {userTeam.code} purse after: {formatCurrency(evaluation.userPurseAfter ?? 0, mode.league)}
                </span>{' '}
                •{' '}
                <span className="text-slate-400 tabular-nums">
                  {partnerTeam.code} purse after: {formatCurrency(evaluation.partnerPurseAfter ?? 0, mode.league)}
                </span>
              </div>
            ) : (
              <div className="text-slate-400">{evaluation.reason}</div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white"
            >
              Done
            </button>
            <button
              disabled={!evaluation.valid}
              onClick={handleConfirm}
              className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-xs font-black flex items-center gap-1.5"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Confirm Trade
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
