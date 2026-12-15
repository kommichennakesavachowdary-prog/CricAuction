import React, { useMemo, useState } from 'react';
import { Award, ListFilter, Search, Users, X } from 'lucide-react';
import { LeagueId, Player } from '../types';
import { formatCurrency } from '../utils/currency';
import { TeamCrest } from './TeamCrest';
import { PlayerAvatar } from './PlayerAvatar';

export interface SoldPlayerItem {
  player: Player;
  teamCode: string;
  price: number;
  via: 'AUCTION' | 'RTM';
}

interface RosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  league: LeagueId;
  queue: Player[];
  currentIndex: number;
  soldItems: SoldPlayerItem[];
  unsoldPlayers: Player[];
  onRequeueUnsold?: () => void;
}

export const RosterModal: React.FC<RosterModalProps> = ({
  isOpen,
  onClose,
  league,
  queue,
  currentIndex,
  soldItems,
  unsoldPlayers,
  onRequeueUnsold,
}) => {
  const [tab, setTab] = useState<'POOL' | 'LEADERBOARD' | 'SOLD' | 'UNSOLD'>('POOL');
  const [query, setQuery] = useState('');
  const [setFilter, setSetFilter] = useState<string>('ALL');

  const remainingPool = useMemo(() => queue.slice(currentIndex), [queue, currentIndex]);
  const sets = useMemo(() => {
    const s = Array.from(new Set(remainingPool.map((p) => p.set)));
    return ['ALL', ...s];
  }, [remainingPool]);

  const filteredPool = useMemo(() => {
    const q = query.trim().toLowerCase();
    return remainingPool.filter((p) => {
      if (setFilter !== 'ALL' && p.set !== setFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q)
      );
    });
  }, [remainingPool, query, setFilter]);

  const leaderboard = useMemo(
    () => [...soldItems].sort((a, b) => b.price - a.price),
    [soldItems]
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#101418] border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-black uppercase text-white">
              Auction Roster &amp; Pool
            </h2>
            <p className="text-xs text-slate-400">
              {remainingPool.length} upcoming • {soldItems.length} sold • {unsoldPlayers.length} unsold
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2.5 bg-[#0B0E12] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'POOL', label: `Player Pool (${remainingPool.length})` },
                { id: 'LEADERBOARD', label: 'Leaderboard' },
                { id: 'SOLD', label: `Sold (${soldItems.length})` },
                { id: 'UNSOLD', label: `Unsold (${unsoldPlayers.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  tab === t.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'UNSOLD' && unsoldPlayers.length > 0 && onRequeueUnsold && (
            <button
              onClick={() => {
                onRequeueUnsold();
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 text-xs font-bold"
            >
              Accelerated Re-Auction ({unsoldPlayers.length})
            </button>
          )}
        </div>

        {/* Search/Filter for POOL */}
        {tab === 'POOL' && (
          <div className="px-5 py-3 border-b border-slate-800/80 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search player, role, or country..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0B0E12] border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <ListFilter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={setFilter}
                onChange={(e) => setSetFilter(e.target.value)}
                className="bg-[#0B0E12] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-emerald-500"
              >
                {sets.map((s) => (
                  <option key={s} value={s}>
                    {s === 'ALL' ? 'All Sets' : s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === 'POOL' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredPool.map((p, idx) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl bg-[#0B0E12] border border-slate-800 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar id={p.id} name={p.name} countryCode={p.countryCode} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {p.set}
                        </span>
                        {idx === 0 && setFilter === 'ALL' && !query && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                            ON STAGE
                          </span>
                        )}
                        {p.isOverseas && (
                          <span className="text-[9px] font-bold px-1 py-0.5 rounded bg-sky-500/15 text-sky-400">
                            OS
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-white mt-1 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {p.role} • {p.country} • OVR {p.rating}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-slate-500">Base</div>
                    <div className="text-xs font-bold text-amber-400 tabular-nums">
                      {formatCurrency(p.basePrice, league)}
                    </div>
                  </div>
                </div>
              ))}
              {filteredPool.length === 0 && (
                <div className="col-span-full text-center text-xs text-slate-500 py-8">
                  No matching players remaining in pool.
                </div>
              )}
            </div>
          )}

          {(tab === 'LEADERBOARD' || tab === 'SOLD') && (
            <div className="space-y-2">
              {(tab === 'LEADERBOARD' ? leaderboard : soldItems).map((item, i) => (
                <div
                  key={`${item.player.id}-${i}`}
                  className="p-3 rounded-xl bg-[#0B0E12] border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {tab === 'LEADERBOARD' && (
                      <div className="w-6 text-center font-mono text-xs font-bold text-amber-400">
                        #{i + 1}
                      </div>
                    )}
                    <TeamCrest code={item.teamCode} size="sm" />
                    <PlayerAvatar id={item.player.id} name={item.player.name} countryCode={item.player.countryCode} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">
                          {item.player.name}
                        </span>
                        {item.via === 'RTM' && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                            RTM
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {item.player.role} • {item.player.country} • Signed by {item.teamCode}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs font-black text-emerald-400 tabular-nums shrink-0 flex items-center gap-1">
                    {tab === 'LEADERBOARD' && i === 0 && <Award className="w-3.5 h-3.5 text-amber-400" />}
                    {formatCurrency(item.price, league)}
                  </div>
                </div>
              ))}
              {soldItems.length === 0 && (
                <div className="text-center text-xs text-slate-500 py-8">
                  No players sold yet.
                </div>
              )}
            </div>
          )}

          {tab === 'UNSOLD' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {unsoldPlayers.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl bg-[#0B0E12] border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{p.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {p.role} • {p.country} • OVR {p.rating}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-rose-400 tabular-nums">
                    {formatCurrency(p.basePrice, league)}
                  </span>
                </div>
              ))}
              {unsoldPlayers.length === 0 && (
                <div className="col-span-full text-center text-xs text-slate-500 py-8">
                  <Users className="w-6 h-6 mx-auto mb-2 text-slate-600" />
                  No unsold players yet.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
