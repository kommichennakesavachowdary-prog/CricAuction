import React, { useMemo, useState } from 'react';
import { getFranchiseByCode } from '../data/franchises';
import { TEAM_LOGOS } from '../data/teamLogos';

interface TeamCrestProps {
  code: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

function buildShieldFallbackUri(code: string, primary: string, secondary: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${primary}"/>
        <stop offset="100%" stop-color="${secondary}"/>
      </linearGradient>
    </defs>
    <path d="M50 6 L88 20 L84 62 C80 78 65 90 50 96 C35 90 20 78 16 62 L12 20 Z" fill="url(#g)" stroke="#FBBF24" stroke-width="4"/>
    <path d="M50 14 L80 25 L77 60 C74 73 62 82 50 88 C38 82 26 73 23 60 L20 25 Z" fill="rgba(6,9,19,0.45)"/>
    <text x="50" y="59" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="24" fill="#FFFFFF">${code}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const TeamCrest: React.FC<TeamCrestProps> = ({ code, size = 'md' }) => {
  const f = getFranchiseByCode(code);
  const primary = f?.primary ?? '#F59E0B';
  const secondary = f?.secondary ?? '#0F172A';
  const logoUrl = TEAM_LOGOS[code];
  const [imgFailed, setImgFailed] = useState(false);

  const fallbackUri = useMemo(
    () => buildShieldFallbackUri(code, primary, secondary),
    [code, primary, secondary]
  );

  const dims =
    size === 'xs'
      ? 'w-7 h-7 rounded-lg p-0.5'
      : size === 'sm'
      ? 'w-9 h-9 rounded-xl p-1'
      : size === 'lg'
      ? 'w-14 h-14 rounded-2xl p-1.5'
      : 'w-11 h-11 rounded-xl p-1';

  return (
    <div
      className={`${dims} flex items-center justify-center shrink-0 border shadow-md relative overflow-hidden bg-white/95`}
      style={{
        borderColor: `${primary}cc`,
        boxShadow: `0 2px 10px ${primary}33`,
      }}
      title={f?.name ?? code}
    >
      <img
        src={!imgFailed && logoUrl ? logoUrl : fallbackUri}
        alt={`${f?.name ?? code} logo`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => {
          if (!imgFailed) setImgFailed(true);
        }}
        className="w-full h-full object-contain"
      />
    </div>
  );
};
