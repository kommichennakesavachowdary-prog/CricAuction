import React from 'react';
import {
  BarChart3,
  BookOpen,
  Gamepad2,
  Gavel,
  Mic,
  MicOff,
  SlidersHorizontal,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { VoiceSettings } from '../types';

export type AppRoute = 'HUB' | 'AUCTION' | 'SUMMARY' | 'MINI_GAMES' | 'STATS' | 'GUIDE';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  managerName: string;
  voiceSettings: VoiceSettings;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onOpenSettings: () => void;
  inActiveAuction?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  route,
  onNavigate,
  managerName,
  voiceSettings,
  onToggleSound,
  onToggleVoice,
  onOpenSettings,
  inActiveAuction,
}) => {
  const navItems: Array<{ id: AppRoute; label: string; icon: React.ReactNode }> = [
    { id: 'HUB', label: 'Auction Hub', icon: <Gavel className="w-3.5 h-3.5" /> },
    { id: 'MINI_GAMES', label: 'Mini Games', icon: <Gamepad2 className="w-3.5 h-3.5" /> },
    { id: 'STATS', label: 'Stats', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'GUIDE', label: 'Guide', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#080A0C]/95 backdrop-blur-md border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
        {/* Brand */}
        <button
          onClick={() => onNavigate('HUB')}
          className="flex items-center gap-2.5 text-left group shrink-0"
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-500 via-red-600 to-rose-700 flex items-center justify-center shadow-lg shadow-rose-500/20 border border-rose-400/40 group-hover:scale-105 transition-transform">
            <Gavel className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-xl font-black tracking-wide text-white leading-none">
                CRICK<span className="text-emerald-400">AUCTION</span>
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                PRO
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:block leading-none mt-0.5">
              IPL &amp; The Hundred Live Simulator
            </p>
          </div>
        </button>

        {/* Center Nav */}
        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70 border border-transparent'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onToggleSound}
            title={voiceSettings.soundEnabled ? 'Mute Sound FX' : 'Enable Sound FX'}
            className={`px-2 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors ${
              voiceSettings.soundEnabled
                ? 'bg-[#101418] border-slate-700 text-emerald-400 hover:border-emerald-500/50'
                : 'bg-[#101418] border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
          >
            {voiceSettings.soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span className="hidden lg:inline">{voiceSettings.soundEnabled ? 'SFX' : 'Muted'}</span>
          </button>

          <button
            onClick={onToggleVoice}
            title={voiceSettings.voiceEnabled ? 'Voice Auctioneer ON' : 'Voice Auctioneer OFF'}
            className={`px-2 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors ${
              voiceSettings.voiceEnabled
                ? 'bg-[#101418] border-slate-700 text-emerald-400 hover:border-emerald-500/50'
                : 'bg-[#101418] border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
          >
            {voiceSettings.voiceEnabled ? (
              <Mic className="w-3.5 h-3.5" />
            ) : (
              <MicOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden lg:inline">
              {voiceSettings.voiceEnabled ? 'Voice ON' : 'Voice OFF'}
            </span>
          </button>

          <button
            onClick={onOpenSettings}
            title="Room & Voice Settings"
            className="p-1.5 rounded-lg bg-[#101418] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <div className="hidden md:flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-lg bg-[#101418] border border-slate-800 text-xs">
            <User className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold text-slate-200 max-w-[90px] truncate">{managerName}</span>
            {inActiveAuction && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Live Auction" />
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
