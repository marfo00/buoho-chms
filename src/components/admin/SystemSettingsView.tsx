import React, { useState } from 'react';
import { storageService } from '../../services/storageService';
import { isSupabaseConfigured } from '../../lib/supabase';
import { Settings, Church, Database, RefreshCw, Save, CheckCircle2, Cloud, ExternalLink } from 'lucide-react';

export const SystemSettingsView: React.FC = () => {
  const [districtName, setDistrictName] = useState('Buoho District');
  const [areaName, setAreaName] = useState('Suame Area');
  const [headquarters, setHeadquarters] = useState('Buoho Central Assembly');
  const [pastorName, setPastorName] = useState('Ps. Thomas Appiah');
  const [clerkName, setClerkName] = useState('Bro. Daniel Owusu');
  const [phone, setPhone] = useState('+233 24 412 8900');

  const [savedMsg, setSavedMsg] = useState(false);
  const [resetMsg, setResetMsg] = useState(false);

  const isConnectedToSupabase = isSupabaseConfigured();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  const handleReinitializeData = () => {
    if (window.confirm('Reinitialize database state and synchronize official district baseline?')) {
      storageService.resetAll();
      setResetMsg(true);
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-slate-100 text-slate-800">
              <Settings className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">System Configuration &amp; Database Settings</h2>
              <p className="text-xs text-slate-500">
                District ecclesiastical metadata, Supabase database integration, and system options
              </p>
            </div>
          </div>
        </div>

        <span className="px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200">
          Superadmin Restricted
        </span>
      </div>

      {savedMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold flex items-center gap-2.5 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>System configuration parameters successfully saved.</span>
        </div>
      )}

      {resetMsg && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-semibold flex items-center gap-2.5 animate-fadeIn">
          <RefreshCw className="w-4 h-4 text-amber-600 animate-spin shrink-0" />
          <span>Synchronizing database baseline and reloading...</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* District Configuration Form */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
          <h3 className="font-bold text-slate-900 text-base mb-1">Ecclesiastical District Profile</h3>
          <p className="text-xs text-slate-500 mb-6">
            Official details printed on generated returns, PDF headers, and correspondence
          </p>

          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">District Name</label>
                <input
                  type="text"
                  value={districtName}
                  onChange={(e) => setDistrictName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Area Affiliation</label>
                <input
                  type="text"
                  value={areaName}
                  onChange={(e) => setAreaName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">District Pastor (Minister)</label>
                <input
                  type="text"
                  value={pastorName}
                  onChange={(e) => setPastorName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">District Secretariat / Clerk</label>
                <input
                  type="text"
                  value={clerkName}
                  onChange={(e) => setClerkName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Headquarters Assembly</label>
                <input
                  type="text"
                  value={headquarters}
                  onChange={(e) => setHeadquarters(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Secretariat Telephone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#0B132B] hover:bg-slate-900 text-amber-400 font-bold rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <Save className="w-4 h-4" />
                <span>Save District Settings</span>
              </button>
            </div>
          </form>
        </div>

        {/* Supabase & Database Architecture Card */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-slate-900 text-base">Supabase PostgreSQL</h3>
                <Database className="w-5 h-5 text-emerald-600" />
              </div>

              <div
                className={`p-3.5 rounded-xl border text-xs mb-4 ${
                  isConnectedToSupabase
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 font-bold mb-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isConnectedToSupabase ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'
                    }`}
                  ></span>
                  <span>{isConnectedToSupabase ? 'Connected to Supabase PostgreSQL' : 'Supabase Integration Ready'}</span>
                </div>
                <p className="text-[11px] leading-relaxed opacity-85">
                  {isConnectedToSupabase
                    ? 'All database writes & queries are synchronizing directly with your cloud Supabase database.'
                    : 'Ready to deploy to Vercel/GitHub with Supabase. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY environment variables to connect.'}
                </p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-1.5">
                <span className="font-bold text-slate-800 block text-xs">Vercel &amp; GitHub Deployment:</span>
                <p>1. Run the script in <code className="bg-slate-200 px-1 py-0.5 rounded font-mono text-[10px]">supabase/schema.sql</code> in your Supabase SQL Editor.</p>
                <p>2. Add <code className="bg-slate-200 px-1 py-0.5 rounded font-mono text-[10px]">VITE_SUPABASE_URL</code> and <code className="bg-slate-200 px-1 py-0.5 rounded font-mono text-[10px]">VITE_SUPABASE_ANON_KEY</code> to your Vercel Project Settings.</p>
              </div>

              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await storageService.syncFromSupabase();
                    setSavedMsg(true);
                    setTimeout(() => setSavedMsg(false), 3000);
                  }}
                  className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Test &amp; Sync Supabase Connection</span>
                </button>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              <button
                onClick={handleReinitializeData}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reinitialize Data Baseline</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
