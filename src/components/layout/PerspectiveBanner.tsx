import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Eye, ArrowRight, X } from 'lucide-react';

export const PerspectiveBanner: React.FC = () => {
  const { perspective, exitPerspective } = useAuth();

  if (!perspective || !perspective.isSimulated) {
    return null;
  }

  return (
    <div className="bg-amber-500 text-slate-950 px-4 py-2.5 flex items-center justify-between shadow-md text-sm font-medium z-50 sticky top-0 border-b border-amber-600">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-950 text-amber-400 font-bold shrink-0">
          <Eye className="w-4 h-4" />
        </div>
        <div className="leading-tight">
          <span className="font-semibold text-slate-950 uppercase tracking-wide text-xs block">
            Superadmin Inspection Perspective Active
          </span>
          <span className="text-slate-900 text-xs">
            Currently previewing CHMS as: <strong className="font-bold underline">{perspective.label}</strong>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={exitPerspective}
          className="flex items-center gap-1.5 px-3 py-1 bg-slate-950 text-amber-400 hover:bg-slate-900 rounded-md text-xs font-semibold shadow-sm transition-all cursor-pointer"
        >
          <span>Exit Perspective</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
