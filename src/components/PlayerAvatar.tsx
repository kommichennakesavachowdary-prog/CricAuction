import React, { useMemo, useState } from 'react';
import { PLAYER_PHOTOS } from '../data/playerPhotos';
import { PlayerRole } from '../types';

interface PlayerAvatarProps {
  id: string;
  name: string;
  role?: PlayerRole;
  countryCode?: string;
  accentColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const COUNTRY_JERSEYS: Record<string, [string, string]> = {
  IN: ['#1D4ED8', '#F97316'],
  AU: ['#CA8A04', '#16A34A'],
  GB: ['#DC2626', '#1E3A8A'],
  ZA: ['#15803D', '#FACC15'],
  NZ: ['#1E293B', '#94A3B8'],
  WI: ['#7F1D1D', '#F59E0B'],
  AF: ['#0284C7', '#DC2626'],
  LK: ['#1E40AF', '#FACC15'],
  PK: ['#166534', '#86EFAC'],
};

function hashCode(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function buildIllustratedPortraitUri(
  id: string,
  name: string,
  countryCode = 'IN',
  accentColor?: string
): string {
  const h = hashCode(id + name);
  const [c1, c2] = COUNTRY_JERSEYS[countryCode] ?? ['#0F172A', '#F59E0B'];
  const jersey = accentColor || c1;

  const skinTones =
    countryCode === 'IN' || countryCode === 'LK' || countryCode === 'AF' || countryCode === 'PK'
      ? ['#C68B59', '#B87A4B', '#D49A6A', '#9C6644']
      : countryCode === 'WI'
      ? ['#6F422B', '#8D5534', '#5A3420']
      : ['#F1C27D', '#E0AC69', '#D69E66', '#C68642'];

  const skin = skinTones[h % skinTones.length];
  const hairColors = ['#111827', '#1F2937', '#3B2F2F', '#4A3728'];
  const hair = hairColors[(h >> 2) % hairColors.length];
  const hasBeard = h % 3 !== 0;
  const hasCap = h % 4 === 0;
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0B1221"/>
        <stop offset="100%" stop-color="${jersey}"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="20" fill="url(#bg)"/>
    <circle cx="96" cy="22" r="24" fill="${c2}" opacity="0.2"/>
    <path d="M22 120 C24 92 42 84 60 84 C78 84 96 92 98 120 Z" fill="${jersey}" stroke="${c2}" stroke-width="2.5"/>
    <path d="M47 84 L60 98 L73 84" fill="none" stroke="${c2}" stroke-width="2.5"/>
    <rect x="52" y="68" width="16" height="20" rx="6" fill="${skin}"/>
    <ellipse cx="60" cy="51" rx="19" ry="22" fill="${skin}"/>
    ${
      hasCap
        ? `<path d="M40 44 C41 26 79 26 80 44 Z" fill="${jersey}"/><rect x="38" y="40" width="44" height="6" rx="3" fill="${c2}"/>`
        : `<path d="M40 48 C40 28 80 28 80 48 C75 36 45 36 40 48 Z" fill="${hair}"/>`
    }
    <circle cx="53" cy="51" r="2.2" fill="#0F172A"/>
    <circle cx="67" cy="51" r="2.2" fill="#0F172A"/>
    ${
      hasBeard
        ? `<path d="M43 56 C44 70 76 70 77 56 C72 64 48 64 43 56 Z" fill="${hair}" opacity="0.72"/>`
        : ''
    }
    <path d="M54 61 Q60 65 66 61" fill="none" stroke="#451A03" stroke-width="2" stroke-linecap="round"/>
    <text x="60" y="112" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="11" fill="#FFFFFF" opacity="0.92">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  id,
  name,
  countryCode = 'IN',
  accentColor,
  size = 'md',
  className = '',
}) => {
  const fallbackUri = useMemo(
    () => buildIllustratedPortraitUri(id, name, countryCode, accentColor),
    [id, name, countryCode, accentColor]
  );

  const primaryPhoto = PLAYER_PHOTOS[id];
  const [useFallback, setUseFallback] = useState(false);

  const sizeClass =
    size === 'xs'
      ? 'w-7 h-7 rounded-lg'
      : size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
      ? 'w-16 h-16 rounded-2xl'
      : size === 'xl'
      ? 'w-24 h-24 rounded-2xl'
      : 'w-11 h-11 rounded-xl';

  const imgSrc = !useFallback && primaryPhoto ? primaryPhoto : fallbackUri;

  return (
    <div
      className={`${sizeClass} relative overflow-hidden shrink-0 border border-amber-400/30 bg-[#0B1221] shadow-md ${className}`}
    >
      <img
        src={imgSrc}
        alt={name}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => {
          if (!useFallback) setUseFallback(true);
        }}
        className="w-full h-full object-cover object-top"
      />
    </div>
  );
};
