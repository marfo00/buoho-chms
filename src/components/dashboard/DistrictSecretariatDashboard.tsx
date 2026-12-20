import React, { useEffect, useState } from 'react';
import { FileText, HeartHandshake, ShieldCheck, Wallet } from 'lucide-react';
import { storageService } from '../../services/storageService';
import { useAuth } from '../../context/AuthContext';

export const DistrictSecretariatDashboard: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { currentUser } = useAuth();
  const [, setTick] = useState(0);

  useEffect(() => {
    const reload = () => setTick((t) => t + 1);
    window.addEventListener('chms-data-updated', reload);
    return () => window.removeEventListener('chms-data-updated', reload);
  }, []);

  const settings = storageService.getSettings();
  const officers = storageService.getOfficers();
  const returns = storageService.getReturns();
  const welfare = storageService.getWelfareEvents();
  const tx = storageService.getTransactions();

  const totalIncome = tx.filter((t) => t.type === 'Income').reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-5">
      <div className="bg-[#0B1B4F] text-white rounded-2xl p-6">
        <p className="text-[11px] font-bold uppercase tracking-widest text-[#F8C300]">District Secretariat</p>
        <h2 className="text-xl font-bold mt-1">Welcome, {currentUser?.name}</h2>
        <p className="text-xs text-slate-300 mt-1">Returns compilation, officer verification, welfare reconciliation, and financial records.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button type="button" onClick={() => onNavigate('officers')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <ShieldCheck className="w-4 h-4 text-[#12307D] mb-2" />
          <div className="text-2xl font-bold tabular-nums">{officers.length}</div>
          <div className="text-xs text-slate-500">District Officers</div>
        </button>
        <button type="button" onClick={() => onNavigate('welfare')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <HeartHandshake className="w-4 h-4 text-[#12307D] mb-2" />
          <div className="text-2xl font-bold tabular-nums">{welfare.length}</div>
          <div className="text-xs text-slate-500">Welfare Events</div>
        </button>
        <button type="button" onClick={() => onNavigate('reports')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <FileText className="w-4 h-4 text-[#12307D] mb-2" />
          <div className="text-2xl font-bold tabular-nums">{returns.length}</div>
          <div className="text-xs text-slate-500">District Returns</div>
        </button>
        <button type="button" onClick={() => onNavigate('finance')} className="bg-white border border-slate-200 rounded-2xl p-5 text-left cursor-pointer">
          <Wallet className="w-4 h-4 text-emerald-700 mb-2" />
          <div className="text-xl font-bold tabular-nums">{settings.currencySymbol} {totalIncome.toLocaleString()}</div>
          <div className="text-xs text-slate-500">Recorded Income</div>
        </button>
      </div>
    </div>
  );
};
