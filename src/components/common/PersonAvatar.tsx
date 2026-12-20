import React from 'react';
import { getInitials, isSafeImageUrl } from '../../lib/imageUtils';

interface PersonAvatarProps {
  name: string;
  photoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PersonAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

const PALETTES = [
  'bg-[#0B1B4F] text-white',
  'bg-[#12307D] text-white',
  'bg-[#1E40AF] text-white',
  'bg-[#1E3A5F] text-white',
  'bg-[#0F4C5C] text-white',
  'bg-[#334155] text-white',
];

function getTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % PALETTES.length;
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

export const PersonAvatar: React.FC<PersonAvatarProps> = ({
  name,
  photoUrl,
  size = 'md',
  className = '',
}) => {
  const safeUrl = isSafeImageUrl(photoUrl) ? photoUrl : undefined;

  if (safeUrl) {
    return (
      <img
        src={safeUrl}
        alt={name}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover object-top shrink-0 ring-1 ring-slate-200 bg-slate-100 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} ${getTone(name)} rounded-full flex items-center justify-center font-semibold tracking-tight shrink-0 select-none ${className}`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
};
