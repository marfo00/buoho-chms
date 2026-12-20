import React from 'react';

export const DEFAULT_CHURCH_LOGO_URL = '/assets/aistudio/buoho_central_logo_3768320d.jpg';

interface ChurchLogoProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  customLogoUrl?: string;
  showSubtext?: boolean;
  className?: string;
}

export const ChurchLogo: React.FC<ChurchLogoProps> = ({
  size = 'md',
  label = 'BUOHO DISTRICT',
  customLogoUrl,
  showSubtext = false,
  className = '',
}) => {
  const dims =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const src = customLogoUrl || DEFAULT_CHURCH_LOGO_URL;

  return (
    <div className={`inline-flex items-center gap-2.5 select-none min-w-0 ${className}`}>
      <div
        className={`${dims} rounded-full bg-white p-0.5 flex items-center justify-center shrink-0 ring-2 ring-[#F8C300]/70 shadow-sm overflow-hidden`}
      >
        <img
          src={src}
          alt={`The Church of Pentecost — ${label}`}
          className="w-full h-full object-contain rounded-full"
          loading="eager"
          decoding="async"
        />
      </div>
      {showSubtext && (
        <div className="min-w-0">
          <div className="text-xs font-bold tracking-tight text-current leading-tight truncate">
            The Church of Pentecost
          </div>
          <div className="text-[10px] font-semibold tracking-wider uppercase text-[#F8C300] leading-tight truncate">
            {label}
          </div>
        </div>
      )}
    </div>
  );
};
