import React from 'react';
import { getFranchiseByCode } from '../data/franchises';

interface TeamCrestProps {
  code: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const TeamCrest: React.FC<TeamCrestProps> = ({ code, size = 'md' }) => {
  const f = getFranchiseByCode(code);
  const primary = f?.primary ?? '#10B981';
  const secondary = f?.secondary ?? '#0F172A';

  const dims =
    size === 'xs'
      ? 'w-6 h-6 text-[9px]'
      : size === 'sm'
      ? 'w-8 h-8 text-[10px]'
      : size === 'lg'
      ? 'w-12 h-12 text-xs'
      : 'w-10 h-10 text-[11px]';

  return (
    <div
      className={`${dims} rounded-xl flex items-center justify-center font-black tracking-tight shrink-0 border shadow-inner relative overflow-hidden`}
      style={{
        background: `linear-gradient(135deg, ${primary}28 0%, ${secondary}cc 100%)`,
        borderColor: `${primary}88`,
        color: '#ffffff',
      }}
      title={f?.name ?? code}
    >
      <span
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundColor: primary }}
      />
      <span className="relative z-10 drop-shadow">{code}</span>
    </div>
  );
};
