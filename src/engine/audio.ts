import { LeagueId, VoiceSettings } from '../types';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export interface TeamAnthemSpec {
  title: string;
  chant: string;
  wave: OscillatorType;
  notes: Array<[number, number, number]>; // [freq, startSec, durSec]
  bass: Array<[number, number, number]>;
}

export const TEAM_ANTHEMS: Record<string, TeamAnthemSpec> = {
  CSK: {
    title: 'Whistle Podu!',
    chant: 'Whistle Podu! Chennai Super Kings!',
    wave: 'sine',
    notes: [
      [1046.5, 0.0, 0.14],
      [1174.66, 0.16, 0.14],
      [1318.51, 0.32, 0.24],
      [1046.5, 0.6, 0.14],
      [1318.51, 0.78, 0.14],
      [1567.98, 0.96, 0.32],
      [1318.51, 1.34, 0.16],
      [1567.98, 1.54, 0.45],
    ],
    bass: [
      [130.81, 0.0, 0.25],
      [130.81, 0.5, 0.25],
      [196.0, 1.0, 0.25],
      [130.81, 1.5, 0.45],
    ],
  },
  MI: {
    title: 'Duniya Hila Denge',
    chant: 'Mumbai Indians! One Family!',
    wave: 'sawtooth',
    notes: [
      [523.25, 0.0, 0.18],
      [523.25, 0.2, 0.14],
      [659.25, 0.38, 0.22],
      [783.99, 0.64, 0.22],
      [880.0, 0.9, 0.2],
      [783.99, 1.14, 0.18],
      [1046.5, 1.38, 0.55],
    ],
    bass: [
      [130.81, 0.0, 0.3],
      [164.81, 0.45, 0.3],
      [196.0, 0.9, 0.35],
      [130.81, 1.38, 0.55],
    ],
  },
  RCB: {
    title: 'Play Bold Anthem',
    chant: 'Play Bold! Royal Challengers Bengaluru!',
    wave: 'sawtooth',
    notes: [
      [440.0, 0.0, 0.18],
      [523.25, 0.2, 0.18],
      [659.25, 0.4, 0.26],
      [587.33, 0.72, 0.16],
      [659.25, 0.92, 0.18],
      [880.0, 1.16, 0.55],
    ],
    bass: [
      [110.0, 0.0, 0.35],
      [130.81, 0.45, 0.35],
      [164.81, 0.9, 0.25],
      [110.0, 1.16, 0.55],
    ],
  },
  KKR: {
    title: 'Korbo Lorbo Jeetbo',
    chant: 'Korbo Lorbo Jeetbo! Kolkata Knight Riders!',
    wave: 'triangle',
    notes: [
      [392.0, 0.0, 0.2],
      [493.88, 0.24, 0.2],
      [587.33, 0.48, 0.24],
      [783.99, 0.78, 0.24],
      [739.99, 1.06, 0.18],
      [783.99, 1.28, 0.5],
    ],
    bass: [
      [98.0, 0.0, 0.4],
      [146.83, 0.6, 0.4],
      [98.0, 1.25, 0.55],
    ],
  },
  SRH: {
    title: 'Orange Army Roar',
    chant: 'Go Orange Army! Sunrisers Hyderabad!',
    wave: 'sawtooth',
    notes: [
      [493.88, 0.0, 0.16],
      [659.25, 0.18, 0.16],
      [783.99, 0.38, 0.2],
      [987.77, 0.62, 0.24],
      [880.0, 0.9, 0.16],
      [987.77, 1.12, 0.52],
    ],
    bass: [
      [123.47, 0.0, 0.32],
      [164.81, 0.45, 0.32],
      [196.0, 0.95, 0.55],
    ],
  },
  RR: {
    title: 'Halla Bol Fanfare',
    chant: 'Halla Bol! Rajasthan Royals!',
    wave: 'triangle',
    notes: [
      [587.33, 0.0, 0.16],
      [659.25, 0.18, 0.16],
      [739.99, 0.36, 0.18],
      [880.0, 0.58, 0.22],
      [987.77, 0.84, 0.2],
      [1174.66, 1.08, 0.52],
    ],
    bass: [
      [146.83, 0.0, 0.3],
      [220.0, 0.55, 0.35],
      [146.83, 1.08, 0.52],
    ],
  },
  DC: {
    title: 'Roar Macha Beat',
    chant: 'Roar Macha! Delhi Capitals!',
    wave: 'square',
    notes: [
      [523.25, 0.0, 0.14],
      [523.25, 0.18, 0.14],
      [698.46, 0.38, 0.22],
      [659.25, 0.64, 0.16],
      [783.99, 0.84, 0.2],
      [1046.5, 1.1, 0.5],
    ],
    bass: [
      [130.81, 0.0, 0.25],
      [174.61, 0.4, 0.25],
      [196.0, 0.84, 0.55],
    ],
  },
  PBKS: {
    title: 'Sadda Punjab Bhangra',
    chant: 'Sadda Punjab! Punjab Kings!',
    wave: 'triangle',
    notes: [
      [587.33, 0.0, 0.12],
      [659.25, 0.14, 0.12],
      [587.33, 0.28, 0.12],
      [783.99, 0.44, 0.18],
      [880.0, 0.66, 0.16],
      [783.99, 0.86, 0.14],
      [1174.66, 1.06, 0.48],
    ],
    bass: [
      [146.83, 0.0, 0.2],
      [146.83, 0.3, 0.2],
      [196.0, 0.62, 0.25],
      [146.83, 1.06, 0.48],
    ],
  },
  GT: {
    title: 'Aava De Anthem',
    chant: 'Aava De! Gujarat Titans!',
    wave: 'sawtooth',
    notes: [
      [440.0, 0.0, 0.2],
      [554.37, 0.22, 0.2],
      [659.25, 0.44, 0.22],
      [880.0, 0.72, 0.24],
      [987.77, 1.0, 0.2],
      [1108.73, 1.24, 0.5],
    ],
    bass: [
      [110.0, 0.0, 0.4],
      [164.81, 0.6, 0.4],
      [110.0, 1.2, 0.55],
    ],
  },
  LSG: {
    title: 'Ab Apni Baari Hai',
    chant: 'Ab Apni Baari Hai! Lucknow Super Giants!',
    wave: 'sawtooth',
    notes: [
      [466.16, 0.0, 0.18],
      [587.33, 0.2, 0.18],
      [698.46, 0.4, 0.2],
      [932.33, 0.64, 0.24],
      [880.0, 0.92, 0.18],
      [932.33, 1.14, 0.5],
    ],
    bass: [
      [116.54, 0.0, 0.35],
      [174.61, 0.55, 0.35],
      [116.54, 1.14, 0.5],
    ],
  },
};

const DEFAULT_HUNDRED_ANTHEM: TeamAnthemSpec = {
  title: 'Hundred Stadium Fanfare',
  chant: 'Signed for The Hundred!',
  wave: 'sawtooth',
  notes: [
    [523.25, 0.0, 0.18],
    [659.25, 0.2, 0.18],
    [783.99, 0.4, 0.22],
    [1046.5, 0.66, 0.5],
  ],
  bass: [
    [130.81, 0.0, 0.35],
    [196.0, 0.5, 0.5],
  ],
};

export function getTeamAnthemInfo(teamCode: string, teamName?: string): TeamAnthemSpec {
  if (TEAM_ANTHEMS[teamCode]) return TEAM_ANTHEMS[teamCode];
  return {
    ...DEFAULT_HUNDRED_ANTHEM,
    title: `${teamName ?? teamCode} Victory Riff`,
    chant: `${teamName ?? teamCode} make the signing!`,
  };
}

function playCrowdCheer(ctx: AudioContext, startDelay = 0.05) {
  try {
    const duration = 1.4;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, ctx.currentTime + startDelay);
    filter.Q.setValueAtTime(0.8, ctx.currentTime + startDelay);

    const gain = ctx.createGain();
    const now = ctx.currentTime + startDelay;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);
  } catch {
    // Ignore
  }
}

export function playTeamAnthem(teamCode: string, soundEnabled: boolean, teamName?: string) {
  if (!soundEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const spec = getTeamAnthemInfo(teamCode, teamName);
  const now = ctx.currentTime;

  try {
    playCrowdCheer(ctx, 0.02);

    // Lead melody through warm lowpass filter
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, now);
    filter.connect(ctx.destination);

    spec.notes.forEach(([freq, start, dur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = spec.wave;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.linearRampToValueAtTime(0.16, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.03);
    });

    // Bass pulse
    spec.bass.forEach(([freq, start, dur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.18, now + start);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.04);
    });
  } catch {
    // Ignore Web Audio autoplay issues
  }
}

export function playTone(type: 'BID' | 'SOLD' | 'GAVEL' | 'UNSOLD' | 'TICK', enabled: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const play = (
      freq: number,
      start: number,
      dur: number,
      wave: OscillatorType = 'triangle',
      vol = 0.14
    ) => {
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
      play(720, 0, 0.07, 'sine', 0.13);
    } else if (type === 'TICK') {
      play(920, 0, 0.04, 'sine', 0.05);
    } else if (type === 'GAVEL') {
      play(165, 0, 0.11, 'square', 0.2);
      play(125, 0.13, 0.14, 'square', 0.18);
    } else if (type === 'SOLD') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
        play(f, idx * 0.1, 0.24, 'triangle', 0.16)
      );
    } else if (type === 'UNSOLD') {
      play(290, 0, 0.14, 'sawtooth', 0.08);
      play(210, 0.14, 0.22, 'sawtooth', 0.08);
    }
  } catch {
    // Ignore audio context autoplay errors
  }
}

export function formatSpeechCurrency(amount: number, league: LeagueId = 'IPL'): string {
  if (league === 'HUNDRED') {
    if (amount >= 1000) {
      const m = Number((amount / 1000).toFixed(2));
      return `${m} million pounds`;
    }
    return `${Math.round(amount)} thousand pounds`;
  }
  if (amount >= 100) {
    const cr = Number((amount / 100).toFixed(2));
    return `${cr} crore`;
  }
  return `${Math.round(amount)} lakh`;
}

let activePriority: 'HIGH' | 'NORMAL' = 'NORMAL';

export function speakAuctioneer(
  text: string,
  settings: VoiceSettings,
  priority: 'HIGH' | 'NORMAL' = 'HIGH'
) {
  if (!settings.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    if (priority === 'NORMAL' && activePriority === 'HIGH' && window.speechSynthesis.speaking) {
      return;
    }
    window.speechSynthesis.cancel();
    activePriority = priority;
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = settings.rate;
    utter.pitch = settings.pitch;
    if (settings.voiceURI) {
      const match = window.speechSynthesis
        .getVoices()
        .find((v) => v.voiceURI === settings.voiceURI);
      if (match) utter.voice = match;
    }
    utter.onend = () => {
      activePriority = 'NORMAL';
    };
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors
  }
}

export function stopAuctioneerSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      activePriority = 'NORMAL';
    } catch {
      // Ignore
    }
  }
}
