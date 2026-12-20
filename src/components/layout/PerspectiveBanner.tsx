import React from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../lib/permissions';

export const PerspectiveBanner: React.FC<{ onResetTab?: () => void }> = ({ onResetTab }) => {
  const { isSimulating, effectiveRole, effectiveAssemblyName, setPerspective } = useAuth();

  if (!isSimulating) return null;

  return (
    <div className="sticky top-0 z-40 bg-[#F8C300] text-[#0B1B4F] px-4 py-2 border-b border-[#E0B000] flex items-center justify-between gap-3 text-xs font-semibold">
      <div className="flex items-center gap-2 min-w-0 truncate">
        <Eye className="w-4 h-4 shrink-0" />
        <span className="truncate">
          Viewing as {ROLE_LABELS[effectiveRole]}
          {effectiveAssemblyName ? ` — ${effectiveAssemblyName}` : ''}
        </span>
      </div>
      <button
        type="button"
        onClick={() => {
          setPerspective(null);
          onResetTab?.();
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#0B1B4F] text-white rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 hover:bg-[#12307D] cursor-pointer"
      >
        <RotateCcw className="w-3 h-3" />
        Exit View
      </button>
    </div>
  );
};
