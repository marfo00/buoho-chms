import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Eye, ArrowRight, X } from 'lucide-react';

export const PerspectiveBanner: React.FC = () => {
  const { perspective, exitPerspective } = useAuth();

  if (!perspective || !perspective.isSimulated) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 px-3.5 sm:px-4 py-2 sm:py-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 shadow-md text-xs sm:text-sm font-medium z-50 sticky top-0 border-b border-amber-600">
      <div className="flex items-center gap-2.5">
        <div className="flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-950 text-amber-400 font-bold shrink-0">
          <Eye className="w-3.5 h-3.5" />
        </div>
        <div className="leading-tight">
          <span className="font-extrabold text-slate-950 uppercase tracking-wide text-[10px] sm:text-xs block">
            Superadmin Inspection Perspective Active
          </span>
          <span className="text-slate-900 text-[11px] sm:text-xs">
            Previewing: <strong className="font-bold underline">{perspective.label}</strong>
          </span>
        </div>
      </div>

      <div className="flex items-center self-end sm:self-auto gap-2">
        <button
          onClick={exitPerspective}
          className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-950 text-amber-400 hover:bg-slate-900 rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer"
        >
          <span>Exit Perspective</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
