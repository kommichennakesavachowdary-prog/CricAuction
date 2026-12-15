import React, { useEffect, useState } from 'react';
import { Clock, Mic, Volume2, X } from 'lucide-react';
import { RoomSettings, VoiceSettings } from '../types';
import { speakAuctioneer } from '../engine/audio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  voiceSettings: VoiceSettings;
  onUpdateVoiceSettings: (next: VoiceSettings) => void;
  roomSettings: RoomSettings;
  onUpdateRoomSettings: (next: RoomSettings) => void;
  isHost: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  voiceSettings,
  onUpdateVoiceSettings,
  roomSettings,
  onUpdateRoomSettings,
  isHost,
}) => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const refresh = () => {
      setVoices(window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en')));
    };
    refresh();
    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refresh);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-[#101418] border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-black uppercase text-white">
              Room &amp; Voice Settings
            </h2>
            <p className="text-xs text-slate-400">
              Customize bid countdown speed, Web Speech auctioneer, and sound FX
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Bid Timer */}
          <div className="p-4 rounded-xl bg-[#0B0E12] border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Clock className="w-4 h-4 text-emerald-400" />
                Bid Timer (Host)
              </div>
              <span className="text-[11px] text-slate-400">
                {isHost ? 'Editable' : 'Host Controlled'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {([
                { sec: 5, label: '5s Fast' },
                { sec: 10, label: '10s Std' },
                { sec: 15, label: '15s Relax' },
                { sec: 20, label: '20s Chill' },
              ] as const).map((opt) => (
                <button
                  key={opt.sec}
                  disabled={!isHost}
                  onClick={() => onUpdateRoomSettings({ ...roomSettings, timerSeconds: opt.sec })}
                  className={`py-2 rounded-lg text-xs font-bold border transition-colors ${
                    roomSettings.timerSeconds === opt.sec
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  } disabled:opacity-50`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sound Effects */}
          <div className="p-4 rounded-xl bg-[#0B0E12] border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Volume2 className="w-4 h-4 text-emerald-400" />
              <div>
                <div className="text-xs font-bold text-white">Sound Effects &amp; Gavel Chimes</div>
                <div className="text-[11px] text-slate-400">
                  Play Web Audio cues on bids, gavel, and player signings
                </div>
              </div>
            </div>
            <button
              onClick={() =>
                onUpdateVoiceSettings({
                  ...voiceSettings,
                  soundEnabled: !voiceSettings.soundEnabled,
                })
              }
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black border ${
                voiceSettings.soundEnabled
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              {voiceSettings.soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Voice Auctioneer */}
          <div className="p-4 rounded-xl bg-[#0B0E12] border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Mic className="w-4 h-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-bold text-white">Voice Auctioneer (TTS)</div>
                  <div className="text-[11px] text-slate-400">
                    Announces incoming players, current bids, and final hammer
                  </div>
                </div>
              </div>
              <button
                onClick={() =>
                  onUpdateVoiceSettings({
                    ...voiceSettings,
                    voiceEnabled: !voiceSettings.voiceEnabled,
                  })
                }
                className={`px-3.5 py-1.5 rounded-lg text-xs font-black border ${
                  voiceSettings.voiceEnabled
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
              >
                {voiceSettings.voiceEnabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>Speaking Speed</span>
                  <span className="font-mono text-emerald-400">{voiceSettings.rate.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.5}
                  step={0.05}
                  value={voiceSettings.rate}
                  onChange={(e) =>
                    onUpdateVoiceSettings({
                      ...voiceSettings,
                      rate: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                  <span>Voice Pitch</span>
                  <span className="font-mono text-emerald-400">{voiceSettings.pitch.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.4}
                  step={0.05}
                  value={voiceSettings.pitch}
                  onChange={(e) =>
                    onUpdateVoiceSettings({
                      ...voiceSettings,
                      pitch: parseFloat(e.target.value),
                    })
                  }
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Select Voice</label>
                <select
                  value={voiceSettings.voiceURI}
                  onChange={(e) =>
                    onUpdateVoiceSettings({ ...voiceSettings, voiceURI: e.target.value })
                  }
                  className="w-full bg-[#101418] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="">System Default English Voice</option>
                  {voices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() =>
                  speakAuctioneer(
                    'Next player on stage: Virat Kohli. Base price two crore rupees.',
                    { ...voiceSettings, voiceEnabled: true }
                  )
                }
                className="w-full py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-500 text-xs font-bold text-slate-200"
              >
                Test Auctioneer Voice
              </button>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-800 bg-[#0B0E12] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black"
          >
            Save &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
};
