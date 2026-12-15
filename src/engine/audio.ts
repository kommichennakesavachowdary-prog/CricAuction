import { VoiceSettings } from '../types';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(type: 'BID' | 'SOLD' | 'GAVEL' | 'UNSOLD' | 'TICK', enabled: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const play = (freq: number, start: number, dur: number, wave: OscillatorType = 'triangle', vol = 0.14) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(vol, now + start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    };

    if (type === 'BID') {
      play(660, 0, 0.08, 'sine', 0.12);
    } else if (type === 'TICK') {
      play(880, 0, 0.04, 'sine', 0.05);
    } else if (type === 'GAVEL') {
      play(180, 0, 0.12, 'square', 0.18);
      play(140, 0.14, 0.15, 'square', 0.16);
    } else if (type === 'SOLD') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => play(f, idx * 0.11, 0.24, 'triangle', 0.16));
    } else if (type === 'UNSOLD') {
      play(300, 0, 0.15, 'sawtooth', 0.08);
      play(220, 0.14, 0.22, 'sawtooth', 0.08);
    }
  } catch {
    // Ignore audio context autoplay errors
  }
}

export function speakAuctioneer(text: string, settings: VoiceSettings) {
  if (!settings.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = settings.rate;
    utter.pitch = settings.pitch;
    if (settings.voiceURI) {
      const match = window.speechSynthesis.getVoices().find((v) => v.voiceURI === settings.voiceURI);
      if (match) utter.voice = match;
    }
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors
  }
}

export function stopAuctioneerSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}
