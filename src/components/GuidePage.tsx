import React from 'react';
import { ArrowLeftRight, BookOpen, Bot, Shield, Sparkles, Trophy } from 'lucide-react';
import { AUCTION_MODES } from '../data/modes';
import { formatCurrency } from '../utils/currency';

export const GuidePage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      <div className="bg-[#101418] border border-slate-800 rounded-2xl p-6 space-y-2">
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase">
          <BookOpen className="w-4 h-4" /> Official Rulebook &amp; Strategy Guide
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-black uppercase text-white">
          How CrickAuction Works
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Master purse discipline, overseas limits, RTM timing, AI GM archetypes, and trading mechanics.
        </p>
      </div>

      {/* Modes Table */}
      <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 className="font-display text-2xl font-black uppercase text-white">
          Supported Formats &amp; Caps
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {AUCTION_MODES.map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-xl bg-[#0B0E12] border border-slate-800 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-white">{m.name}</span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                  {formatCurrency(m.salaryCap, m.league)}
                </span>
              </div>
              <p className="text-xs text-slate-400">{m.description}</p>
              <div className="text-[11px] text-slate-300 font-semibold pt-1">
                Squad: {m.minSquad}–{m.maxSquad} • Max Overseas: {m.maxOverseas} (XI: {m.maxXiOverseas}) • RTM:{' '}
                {m.rtmEnabled ? 'Enabled' : 'Off'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mechanics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
            <Bot className="w-4 h-4" /> Smart AI Bot Engine
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            AI GMs evaluate every player based on rating curves, squad role shortages, and franchise archetypes (Aggressive Spine, Spin Control, Pace Firepower, Balanced Spread). Every team automatically reserves minimum base price for remaining required squad slots so no manager gets locked below minimum squad size.
          </p>
        </div>

        <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
            <Shield className="w-4 h-4" /> Right-to-Match (RTM) &amp; Increments
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            IPL bidding rises by +₹20 L under ₹5 Cr and +₹25 L at or above ₹5 Cr (The Hundred scales by +£10k / +£20k). In Mega &amp; IPL 2025 modes, franchises holding RTM cards can match the final winning bid for their former players right at the hammer.
          </p>
        </div>

        <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
            <ArrowLeftRight className="w-4 h-4" /> Pre- &amp; Post-Auction Trading
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Propose All-Cash buyouts or 1-for-1 Player Swaps before Mini 2027 auctions, live inside the room, or after completion. Salary cap deltas and overseas caps are validated in real time.
          </p>
        </div>

        <div className="bg-[#101418] border border-slate-800 rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-purple-400 font-bold text-sm">
            <Trophy className="w-4 h-4" /> AI Scout Ratings &amp; Playing XI
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Every finished auction scores all franchises 0–100 across Batting, Pace, Spin, All-Rounder depth, Wicketkeeping, and Purse Efficiency, crowning an AI Scout Winner and letting you customize &amp; export your Playing XI poster.
          </p>
        </div>
      </div>

      <div className="bg-[#101418] border border-slate-800 rounded-2xl p-4 flex items-center gap-3 text-xs text-slate-300">
        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          <strong>Multiplayer Tip:</strong> Create a Private or Public room in the Hub, copy the 6-character code, and share it with friends. Connected devices sync via WebRTC (PeerJS) and local browser tabs sync via BroadcastChannel!
        </span>
      </div>
    </div>
  );
};
