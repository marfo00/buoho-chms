import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  Clock,
  Crosshair,
  FileEdit,
  Home,
  Plus,
  Save,
  Trash2,
  Users,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import { HouseholdDraft, indexedDbService } from '../../services/indexedDbService';
import { compressImageFile } from '../../lib/imageUtils';
import { isFirebaseConfigured } from '../../lib/firebase';
import {
  AgeClass,
  FamilyRelationshipType,
  GpsLocation,
  Household,
  Member,
  MembershipStatus,
} from '../../types/chms';
import { useToast } from '../common/ToastProvider';
import { PersonAvatar } from '../common/PersonAvatar';

interface CollectionMemberInput {
  tempId: string;
  fullName: string;
  relationshipToHead: FamilyRelationshipType;
  gender: 'Male' | 'Female' | 'Unknown';
  dateOfBirth: string;
  approximateAge: string;
  ageClass: AgeClass;
  phone: string;
  occupation: string;
  maritalStatus: string;
  membershipStatus: MembershipStatus;
  waterBaptized: boolean;
  holyGhostBaptized: boolean;
  communicant: boolean;
  photoUrl?: string;
}

interface WizardState {
  draftId: string;
  assemblyId: string;
  community: string;
  householdName: string;
  residentialAddress: string;
  digitalAddress: string;
  landmark: string;
  directions: string;
  gps?: GpsLocation;
  head: CollectionMemberInput;
  others: CollectionMemberInput[];
  dateJoined: string;
  previousChurch: string;
  ministryIds: string[];
  notes: string;
}

const makeMember = (
  relationshipToHead: FamilyRelationshipType = 'Son',
  ageClass: AgeClass = 'Child'
): CollectionMemberInput => ({
  tempId: `tmp-${Math.random().toString(36).slice(2, 9)}`,
  fullName: '',
  relationshipToHead,
  gender: relationshipToHead === 'Wife' || relationshipToHead === 'Daughter' || relationshipToHead === 'Mother' ? 'Female' : 'Unknown',
  dateOfBirth: '',
  approximateAge: '',
  ageClass,
  phone: '',
  occupation: '',
  maritalStatus: ageClass === 'Child' ? 'Single' : '',
  membershipStatus: 'Full Member',
  waterBaptized: false,
  holyGhostBaptized: false,
  communicant: false,
});

const STEPS = [
  { id: 1, label: 'Location' },
  { id: 2, label: 'Head' },
  { id: 3, label: 'Family' },
  { id: 4, label: 'Church' },
  { id: 5, label: 'Review' },
  { id: 6, label: 'Save' },
];

export const HouseholdCollectionView: React.FC<{ onNavigate?: (tab: string) => void }> = ({
  onNavigate,
}) => {
  const { currentUser, effectiveAssemblyId, effectiveAssemblyName } = useAuth();
  const { notify, confirm } = useToast();

  const assemblies = storageService.getAssemblies();
  const ministries = storageService.getMinistries();

  const [mode, setMode] = useState<'hub' | 'wizard' | 'recent' | 'progress'>('hub');
  const [step, setStep] = useState(1);
  const [drafts, setDrafts] = useState<HouseholdDraft[]>([]);
  const [households, setHouseholds] = useState<Household[]>(() => storageService.getHouseholds());
  const [members, setMembers] = useState<Member[]>(() => storageService.getMembers());
  const [gpsBusy, setGpsBusy] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [savedSummary, setSavedSummary] = useState<{ householdCode: string; memberCount: number; syncLabel: string } | null>(null);

  const defaultAssemblyId = effectiveAssemblyId || assemblies[0]?.id || 'loc-buoho-central';

  const makeInitialState = (assemblyId = defaultAssemblyId): WizardState => ({
    draftId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    assemblyId,
    community: '',
    householdName: '',
    residentialAddress: '',
    digitalAddress: '',
    landmark: '',
    directions: '',
    head: { ...makeMember('Head', 'Adult'), maritalStatus: '' },
    others: [],
    dateJoined: new Date().toISOString().slice(0, 10),
    previousChurch: '',
    ministryIds: [],
    notes: '',
  });

  const [form, setForm] = useState<WizardState>(() => makeInitialState());

  const reloadLocal = async () => {
    setHouseholds(storageService.getHouseholds());
    setMembers(storageService.getMembers());
    setDrafts(await indexedDbService.listDrafts());
  };

  useEffect(() => {
    void reloadLocal();
    const handler = () => void reloadLocal();
    window.addEventListener('chms-data-updated', handler);
    return () => window.removeEventListener('chms-data-updated', handler);
  }, []);

  const scopedHouseholds = useMemo(
    () =>
      effectiveAssemblyId
        ? households.filter((h) => h.localAssemblyId === effectiveAssemblyId)
        : households,
    [households, effectiveAssemblyId]
  );

  const scopedMembers = useMemo(
    () =>
      effectiveAssemblyId
        ? members.filter((m) => m.localAssemblyId === effectiveAssemblyId)
        : members,
    [members, effectiveAssemblyId]
  );

  const pendingSyncCount = scopedHouseholds.filter((h) => h.syncStatus === 'pending_sync' || h.syncStatus === 'saved_local').length;
  const syncedCount = scopedHouseholds.filter((h) => h.syncStatus === 'synced').length;

  const selectedAssembly = assemblies.find((a) => a.id === form.assemblyId) || assemblies[0];

  const persistDraft = async (nextForm: WizardState, nextStep: number) => {
    const draft: HouseholdDraft = {
      id: nextForm.draftId,
      updatedAt: new Date().toISOString(),
      step: nextStep,
      enumeratorId: currentUser?.id || '',
      enumeratorName: currentUser?.name || '',
      assemblyId: nextForm.assemblyId,
      assemblyName: selectedAssembly?.name || '',
      data: nextForm as unknown as Record<string, unknown>,
    };
    await indexedDbService.saveDraft(draft);
    setDrafts(await indexedDbService.listDrafts());
  };

  const updateStep = async (next: number) => {
    setStep(next);
    await persistDraft(form, next);
  };

  const startNew = () => {
    setForm(makeInitialState(defaultAssemblyId));
    setStep(1);
    setSavedSummary(null);
    setGpsError('');
    setMode('wizard');
  };

  const resumeDraft = (draft: HouseholdDraft) => {
    setForm(draft.data as unknown as WizardState);
    setStep(Math.min(5, draft.step || 1));
    setSavedSummary(null);
    setGpsError('');
    setMode('wizard');
  };

  const removeDraft = async (id: string) => {
    const ok = await confirm({
      title: 'Discard Draft',
      message: 'Remove this unfinished household draft from local storage?',
      confirmLabel: 'Discard',
      destructive: true,
    });
    if (!ok) return;
    await indexedDbService.deleteDraft(id);
    setDrafts(await indexedDbService.listDrafts());
    notify('Draft removed.', 'info');
  };

  const captureGps = () => {
    if (!navigator.geolocation) {
      setGpsError('GPS is not supported on this device/browser.');
      return;
    }
    setGpsBusy(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const gps: GpsLocation = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy),
          capturedAt: new Date().toISOString(),
        };
        setForm((prev) => ({ ...prev, gps }));
        setGpsBusy(false);
        notify(`GPS captured (±${gps.accuracy}m).`, 'success');
      },
      (err) => {
        setGpsBusy(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Location permission was denied. You can continue without GPS and enter a landmark instead.');
        } else {
          setGpsError('Could not acquire GPS fix. Move near an open window/outdoors or continue with a landmark.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handlePhotoUpload = async (file: File | undefined, target: 'head' | string) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      if (target === 'head') {
        setForm((prev) => ({ ...prev, head: { ...prev.head, photoUrl: dataUrl } }));
      } else {
        setForm((prev) => ({
          ...prev,
          others: prev.others.map((o) => (o.tempId === target ? { ...o, photoUrl: dataUrl } : o)),
        }));
      }
      notify('Photo attached.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    }
  };

  // Duplicate check
  const duplicateWarnings = useMemo(() => {
    const warnings: string[] = [];
    const headName = form.head.fullName.trim().toLowerCase();
    const headPhone = form.head.phone.replace(/\D/g, '');
    if (headName.length >= 3) {
      const nameHit = members.find(
        (m) => m.localAssemblyId === form.assemblyId && m.fullName.trim().toLowerCase() === headName
      );
      if (nameHit) warnings.push(`A member named "${nameHit.fullName}" already exists in this assembly.`);
    }
    if (headPhone.length >= 8) {
      const phoneHit = members.find(
        (m) => m.phone && m.phone.replace(/\D/g, '').endsWith(headPhone.slice(-8))
      );
      if (phoneHit) warnings.push(`Phone matches existing member "${phoneHit.fullName}".`);
    }
    return warnings;
  }, [form.head.fullName, form.head.phone, form.assemblyId, members]);

  const handleFinalSave = async () => {
    const headName = form.head.fullName.trim();
    const asm = assemblies.find((a) => a.id === form.assemblyId) || assemblies[0];
    const now = new Date().toISOString();
    const householdId = `hh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const codePrefix = (asm?.code || 'HH').replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase();
    const householdCode = `${codePrefix}-H${String(households.length + 1).padStart(3, '0')}`;

    const isIncomplete = !headName || !form.community.trim() || (!form.head.phone.trim() && !form.residentialAddress.trim());
    const issues: string[] = [];
    if (!headName) issues.push('Household head name not yet recorded.');
    if (!form.community.trim()) issues.push('Community missing.');
    if (!form.head.phone.trim()) issues.push('Primary phone missing.');
    if (!form.gps) issues.push('GPS coordinates not captured.');

    const headMemberId = headName
      ? `mem-${Date.now().toString(36)}-head`
      : undefined;

    const household: Household = {
      id: householdId,
      householdCode,
      name: form.householdName.trim() || (headName ? `${headName} Household` : `Household ${householdCode}`),
      districtId: 'dist-buoho',
      localAssemblyId: asm?.id || form.assemblyId,
      localAssemblyName: asm?.name || 'Unknown Assembly',
      community: form.community.trim() || 'Unspecified',
      residentialAddress: form.residentialAddress.trim(),
      digitalAddress: form.digitalAddress.trim() || undefined,
      landmark: form.landmark.trim() || undefined,
      directions: form.directions.trim() || undefined,
      gps: form.gps,
      headMemberId,
      headName: headName || undefined,
      primaryPhone: form.head.phone.trim() || undefined,
      notes: form.notes.trim() || undefined,
      verificationStatus: isIncomplete ? 'Incomplete' : 'Unverified',
      verificationIssues: issues.length > 0 ? issues : undefined,
      syncStatus: isFirebaseConfigured() ? 'pending_sync' : 'saved_local',
      dataOrigin: 'field_collection',
      recordedByUserId: currentUser?.id || '',
      recordedByName: currentUser?.name || 'Enumerator',
      createdAt: now,
      updatedAt: now,
    };

    storageService.saveHousehold(household, currentUser);

    let savedMembersCount = 0;

    if (headMemberId && headName) {
      const headMember: Member = {
        id: headMemberId,
        fullName: headName,
        gender: form.head.gender,
        dateOfBirth: form.head.dateOfBirth || undefined,
        approximateAge: form.head.approximateAge ? Number(form.head.approximateAge) : undefined,
        phone: form.head.phone.trim(),
        householdId,
        relationshipToHead: 'Head',
        localAssemblyId: household.localAssemblyId,
        localAssemblyName: household.localAssemblyName,
        districtId: 'dist-buoho',
        membershipStatus: form.head.membershipStatus,
        ageClass: form.head.ageClass || 'Adult',
        dateJoined: form.dateJoined || now.slice(0, 10),
        previousChurch: form.previousChurch.trim() || undefined,
        address: form.residentialAddress.trim() || form.community.trim(),
        digitalAddress: form.digitalAddress.trim() || undefined,
        occupation: form.head.occupation.trim() || undefined,
        maritalStatus: form.head.maritalStatus || undefined,
        waterBaptized: form.head.waterBaptized,
        holyGhostBaptized: form.head.holyGhostBaptized,
        communicant: form.head.communicant,
        ministryIds: form.ministryIds,
        photoUrl: form.head.photoUrl,
        verificationStatus: isIncomplete ? 'Incomplete' : 'Unverified',
        syncStatus: household.syncStatus,
        dataOrigin: 'field_collection',
        recordedBy: currentUser?.name,
        createdAt: now,
        updatedAt: now,
      };
      storageService.addMember(headMember, currentUser);
      storageService.saveHouseholdLink({
        id: `hl-${householdId}-${headMemberId}`,
        householdId,
        memberId: headMemberId,
        relationshipToHead: 'Head',
        isHead: true,
        createdAt: now,
      });
      savedMembersCount += 1;
    }

    for (const o of form.others) {
      const nm = o.fullName.trim();
      if (!nm) continue;
      const mid = `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const mem: Member = {
        id: mid,
        fullName: nm,
        gender: o.gender,
        dateOfBirth: o.dateOfBirth || undefined,
        approximateAge: o.approximateAge ? Number(o.approximateAge) : undefined,
        phone: o.phone.trim(),
        householdId,
        relationshipToHead: o.relationshipToHead,
        localAssemblyId: household.localAssemblyId,
        localAssemblyName: household.localAssemblyName,
        districtId: 'dist-buoho',
        membershipStatus: o.membershipStatus,
        ageClass: o.ageClass,
        dateJoined: form.dateJoined || now.slice(0, 10),
        address: form.residentialAddress.trim() || form.community.trim(),
        digitalAddress: form.digitalAddress.trim() || undefined,
        occupation: o.occupation.trim() || undefined,
        maritalStatus: o.maritalStatus || undefined,
        waterBaptized: o.waterBaptized,
        holyGhostBaptized: o.holyGhostBaptized,
        communicant: o.communicant,
        photoUrl: o.photoUrl,
        verificationStatus: !o.phone.trim() && o.ageClass === 'Adult' ? 'Incomplete' : 'Unverified',
        syncStatus: household.syncStatus,
        dataOrigin: 'field_collection',
        recordedBy: currentUser?.name,
        createdAt: now,
        updatedAt: now,
      };
      storageService.addMember(mem, currentUser);
      storageService.saveHouseholdLink({
        id: `hl-${householdId}-${mid}`,
        householdId,
        memberId: mid,
        relationshipToHead: o.relationshipToHead,
        isHead: false,
        guardianMemberId: o.ageClass === 'Child' ? headMemberId : undefined,
        createdAt: now,
      });
      savedMembersCount += 1;
    }

    await indexedDbService.deleteDraft(form.draftId);
    await reloadLocal();

    const syncLabel = isFirebaseConfigured() ? 'Queued for Sync' : 'Saved Locally (Offline Ready)';
    setSavedSummary({ householdCode, memberCount: savedMembersCount, syncLabel });
    setStep(6);
    notify(`Saved household ${householdCode} with ${savedMembersCount} member(s).`, 'success');
  };

  // -------------------- HUB VIEW --------------------
  if (mode === 'hub') {
    return (
      <div className="space-y-5 max-w-5xl mx-auto">
        {/* Hero Status Panel */}
        <div className="bg-[#0B1B4F] text-white rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#F8C300]">
                HOUSEHOLD DATA COLLECTION
              </p>
              <h2 className="text-xl sm:text-2xl font-bold mt-1 leading-tight">
                {effectiveAssemblyName || 'Buoho District'}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Enumerator: <span className="text-white font-semibold">{currentUser?.name}</span> &middot; Works offline via local device storage
              </p>
            </div>
            <button
              type="button"
              onClick={startNew}
              className="h-12 px-5 bg-[#F8C300] hover:bg-[#E0B000] text-[#0B1B4F] font-bold text-sm rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ClipboardPlus className="w-4 h-4" />
              REGISTER NEW HOUSEHOLD
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 pt-5 border-t border-white/10">
            <div>
              <div className="text-2xl font-bold tabular-nums">{scopedHouseholds.length}</div>
              <div className="text-[11px] text-slate-300">Households</div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums">{scopedMembers.length}</div>
              <div className="text-[11px] text-slate-300">Individuals</div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums text-[#F8C300]">{drafts.length}</div>
              <div className="text-[11px] text-slate-300">Drafts</div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums">{pendingSyncCount}</div>
              <div className="text-[11px] text-slate-300">Local / Pending</div>
            </div>
            <div>
              <div className="text-2xl font-bold tabular-nums text-emerald-400">{syncedCount}</div>
              <div className="text-[11px] text-slate-300">Synced</div>
            </div>
          </div>
        </div>

        {/* 4 Prominent Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={startNew}
            className="bg-white border border-slate-200 hover:border-[#12307D] rounded-2xl p-4 text-left transition-colors cursor-pointer min-h-[96px] flex flex-col justify-between"
          >
            <Plus className="w-5 h-5 text-[#12307D]" />
            <div>
              <div className="text-sm font-bold text-slate-900">Register New Household</div>
              <div className="text-[11px] text-slate-500 mt-0.5">6-step mobile field wizard</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => drafts[0] && resumeDraft(drafts[0])}
            disabled={drafts.length === 0}
            className="bg-white border border-slate-200 hover:border-amber-500 disabled:opacity-50 rounded-2xl p-4 text-left transition-colors cursor-pointer min-h-[96px] flex flex-col justify-between"
          >
            <FileEdit className="w-5 h-5 text-amber-600" />
            <div>
              <div className="text-sm font-bold text-slate-900">Continue Draft ({drafts.length})</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {drafts.length > 0 ? 'Resume latest saved draft' : 'No unfinished drafts'}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('recent')}
            className="bg-white border border-slate-200 hover:border-[#12307D] rounded-2xl p-4 text-left transition-colors cursor-pointer min-h-[96px] flex flex-col justify-between"
          >
            <Clock className="w-5 h-5 text-[#12307D]" />
            <div>
              <div className="text-sm font-bold text-slate-900">My Recent Records</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Review saved households</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('progress')}
            className="bg-white border border-slate-200 hover:border-[#12307D] rounded-2xl p-4 text-left transition-colors cursor-pointer min-h-[96px] flex flex-col justify-between"
          >
            <BarChart3 className="w-5 h-5 text-emerald-700" />
            <div>
              <div className="text-sm font-bold text-slate-900">Collection Progress</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Counts by local assembly</div>
            </div>
          </button>
        </div>

        {/* Saved Drafts List */}
        {drafts.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Saved Offline Drafts</h3>
              <span className="text-xs text-slate-500">{drafts.length} draft(s)</span>
            </div>
            <div className="divide-y divide-slate-100">
              {drafts.map((d) => {
                const st = d.data as unknown as WizardState;
                return (
                  <div key={d.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {st.head?.fullName || st.householdName || 'Unnamed Household Draft'}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {d.assemblyName} &middot; Step {d.step} of 5 &middot; Updated {new Date(d.updatedAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => resumeDraft(d)}
                        className="px-3.5 py-2 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl cursor-pointer"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => void removeDraft(d.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-xl cursor-pointer"
                        aria-label="Discard draft"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------- RECENT RECORDS --------------------
  if (mode === 'recent') {
    return (
      <div className="space-y-4 max-w-5xl mx-auto">
        <button
          type="button"
          onClick={() => setMode('hub')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#12307D] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Collection Hub
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Recent Households ({scopedHouseholds.length})</h3>
            <button
              type="button"
              onClick={() => onNavigate?.('households')}
              className="text-xs font-semibold text-[#12307D] hover:underline cursor-pointer"
            >
              Open Full Directory
            </button>
          </div>
          {scopedHouseholds.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No households recorded yet. Tap “Register New Household” to begin.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {scopedHouseholds.slice(0, 20).map((h) => {
                const count = members.filter((m) => m.householdId === h.id).length;
                return (
                  <div key={h.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{h.name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {h.householdCode} &middot; {h.community} &middot; {count} member(s) &middot; {h.verificationStatus}
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-slate-600 shrink-0">
                      {h.syncStatus === 'synced' ? 'Synced' : h.syncStatus === 'pending_sync' ? 'Pending Sync' : 'Saved Locally'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // -------------------- PROGRESS VIEW --------------------
  if (mode === 'progress') {
    return (
      <div className="space-y-4 max-w-5xl mx-auto">
        <button
          type="button"
          onClick={() => setMode('hub')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#12307D] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Collection Hub
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Collection Progress by Assembly</h3>
            <p className="text-xs text-slate-500 mt-0.5">Live counts computed strictly from saved records.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-xs text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Assembly</th>
                  <th className="text-right px-4 py-3 font-semibold">Households</th>
                  <th className="text-right px-4 py-3 font-semibold">Individuals</th>
                  <th className="text-right px-4 py-3 font-semibold">GPS Captured</th>
                  <th className="text-right px-5 py-3 font-semibold">Incomplete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assemblies.map((a) => {
                  const ah = households.filter((h) => h.localAssemblyId === a.id);
                  const am = members.filter((m) => m.localAssemblyId === a.id);
                  const gpsCount = ah.filter((h) => Boolean(h.gps)).length;
                  const incCount = ah.filter((h) => h.verificationStatus === 'Incomplete').length;
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-medium text-slate-900">{a.name}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{ah.length}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{am.length}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{gpsCount}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-amber-700">{incCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // -------------------- 6-STEP WIZARD --------------------
  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-6">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={async () => {
            if (step < 6) await persistDraft(form, step);
            setMode('hub');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Save Draft &amp; Exit
        </button>
        <span className="text-xs font-semibold text-[#12307D]">
          Step {step} of 6 &middot; {STEPS[step - 1].label}
        </span>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-6 gap-1.5">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={step === 6}
            onClick={() => void updateStep(s.id)}
            className={`text-center py-2 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
              step === s.id
                ? 'bg-[#0B1B4F] text-white'
                : step > s.id
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-white border border-slate-200 text-slate-500'
            }`}
          >
            <span className="hidden sm:inline">{s.label}</span>
            <span className="sm:hidden">{s.id}</span>
          </button>
        ))}
      </div>

      {duplicateWarnings.length > 0 && step >= 2 && step <= 5 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <div className="space-y-0.5">
            <div className="font-bold">Possible Duplicate Detected</div>
            {duplicateWarnings.map((w, i) => (
              <div key={i}>{w}</div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        {/* STEP 1 — LOCATION & GPS */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Household Location</h3>
              <p className="text-xs text-slate-500 mt-0.5">Optional fields may be left blank and completed later.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Local Assembly</label>
              <select
                value={form.assemblyId}
                disabled={Boolean(effectiveAssemblyId)}
                onChange={(e) => setForm((p) => ({ ...p, assemblyId: e.target.value }))}
                className="w-full h-11 px-3 text-sm border border-slate-200 rounded-xl bg-white disabled:bg-slate-50"
              >
                {assemblies.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Community / Suburb *</label>
                <input
                  type="text"
                  value={form.community}
                  onChange={(e) => setForm((p) => ({ ...p, community: e.target.value }))}
                  placeholder="e.g. Buoho New Site"
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Household Label (Optional)</label>
                <input
                  type="text"
                  value={form.householdName}
                  onChange={(e) => setForm((p) => ({ ...p, householdName: e.target.value }))}
                  placeholder="e.g. Mensah Family"
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Residential Address</label>
                <input
                  type="text"
                  value={form.residentialAddress}
                  onChange={(e) => setForm((p) => ({ ...p, residentialAddress: e.target.value }))}
                  placeholder="House No. / Street"
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Digital Address (Optional)</label>
                <input
                  type="text"
                  value={form.digitalAddress}
                  onChange={(e) => setForm((p) => ({ ...p, digitalAddress: e.target.value }))}
                  placeholder="e.g. AK-123-4567"
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Landmark &amp; Directions</label>
              <textarea
                rows={2}
                value={form.landmark}
                onChange={(e) => setForm((p) => ({ ...p, landmark: e.target.value }))}
                placeholder="e.g. Second blue gate behind the basic school"
                className="w-full p-3 text-sm border border-slate-200 rounded-xl"
              />
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <div className="font-semibold text-slate-900">GPS Coordinates (With Permission)</div>
                {form.gps ? (
                  <div className="text-emerald-700 font-mono mt-0.5 tabular-nums">
                    {form.gps.latitude}, {form.gps.longitude} (±{form.gps.accuracy ?? '?'}m)
                  </div>
                ) : (
                  <div className="text-slate-500 mt-0.5">Optional — helps pastoral visitation teams locate this home.</div>
                )}
                {gpsError && <div className="text-rose-700 mt-1">{gpsError}</div>}
              </div>
              <button
                type="button"
                onClick={captureGps}
                disabled={gpsBusy}
                className="h-11 px-4 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Crosshair className="w-4 h-4 text-[#F8C300]" />
                {gpsBusy ? 'Capturing...' : form.gps ? 'Recapture GPS' : 'Capture GPS'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 2 — HOUSEHOLD HEAD */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Household Head</h3>
                <p className="text-xs text-slate-500 mt-0.5">Leave unknown fields blank — records can be completed later.</p>
              </div>
              <label className="cursor-pointer inline-flex items-center gap-2">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => void handlePhotoUpload(e.target.files?.[0], 'head')}
                />
                <span className="h-10 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5">
                  <Camera className="w-4 h-4" />
                  {form.head.photoUrl ? 'Retake' : 'Photo'}
                </span>
              </label>
            </div>

            {form.head.photoUrl && (
              <div className="flex items-center gap-3">
                <PersonAvatar name={form.head.fullName || 'Head'} photoUrl={form.head.photoUrl} size="lg" />
                <span className="text-xs text-emerald-700 font-medium">Head photo attached (compressed for mobile storage)</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={form.head.fullName}
                onChange={(e) => setForm((p) => ({ ...p, head: { ...p.head, fullName: e.target.value } }))}
                placeholder="Enter full name"
                className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={form.head.phone}
                  onChange={(e) => setForm((p) => ({ ...p, head: { ...p.head, phone: e.target.value } }))}
                  placeholder="e.g. 024 000 0000"
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                <select
                  value={form.head.gender}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, head: { ...p.head, gender: e.target.value as 'Male' | 'Female' | 'Unknown' } }))
                  }
                  className="w-full h-11 px-3 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  <option value="Unknown">Not specified</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={form.head.dateOfBirth}
                  onChange={(e) => setForm((p) => ({ ...p, head: { ...p.head, dateOfBirth: e.target.value } }))}
                  className="w-full h-11 px-3 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Approx. Age (if DOB unknown)</label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={form.head.approximateAge}
                  onChange={(e) => setForm((p) => ({ ...p, head: { ...p.head, approximateAge: e.target.value } }))}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Marital Status</label>
                <select
                  value={form.head.maritalStatus}
                  onChange={(e) => setForm((p) => ({ ...p, head: { ...p.head, maritalStatus: e.target.value } }))}
                  className="w-full h-11 px-3 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  <option value="">Not specified</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Widowed">Widowed</option>
                  <option value="Divorced">Divorced</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Occupation</label>
                <input
                  type="text"
                  value={form.head.occupation}
                  onChange={(e) => setForm((p) => ({ ...p, head: { ...p.head, occupation: e.target.value } }))}
                  placeholder="Optional"
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Membership Status</label>
                <select
                  value={form.head.membershipStatus}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, head: { ...p.head, membershipStatus: e.target.value as MembershipStatus } }))
                  }
                  className="w-full h-11 px-3 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  <option value="Full Member">Full Member</option>
                  <option value="New Convert">New Convert</option>
                  <option value="Transferred In">Transferred In</option>
                  <option value="Visitor">Visitor / Non-Member</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 — OTHER HOUSEHOLD MEMBERS */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Other Household Members</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Every spouse, child, or dependent gets their own individual linked profile.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, others: [...p.others, makeMember('Wife', 'Adult')] }))}
                className="h-10 px-3.5 bg-[#0B1B4F] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Spouse
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, others: [...p.others, makeMember('Son', 'Child')] }))}
                className="h-10 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Child
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, others: [...p.others, makeMember('Dependent', 'Teen')] }))}
                className="h-10 px-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Relative / Other
              </button>
            </div>

            {form.others.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-500">
                No additional members added yet. Skip if this is a single-person household.
              </div>
            ) : (
              <div className="space-y-3">
                {form.others.map((m, idx) => (
                  <div key={m.tempId} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">Member #{idx + 1}</span>
                      <div className="flex items-center gap-2">
                        <label className="text-[11px] font-semibold text-[#12307D] cursor-pointer inline-flex items-center gap-1">
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={(e) => void handlePhotoUpload(e.target.files?.[0], m.tempId)}
                          />
                          <Camera className="w-3.5 h-3.5" /> {m.photoUrl ? 'Retake' : 'Photo'}
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({ ...p, others: p.others.filter((x) => x.tempId !== m.tempId) }))
                          }
                          className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                          aria-label="Remove member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Full name"
                        value={m.fullName}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            others: p.others.map((x) => (x.tempId === m.tempId ? { ...x, fullName: e.target.value } : x)),
                          }))
                        }
                        className="h-10 px-3 text-sm bg-white border border-slate-200 rounded-xl"
                      />
                      <select
                        value={m.relationshipToHead}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            others: p.others.map((x) =>
                              x.tempId === m.tempId
                                ? { ...x, relationshipToHead: e.target.value as FamilyRelationshipType }
                                : x
                            ),
                          }))
                        }
                        className="h-10 px-3 text-sm bg-white border border-slate-200 rounded-xl"
                      >
                        {(['Husband', 'Wife', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister', 'Guardian', 'Dependent', 'Relative', 'Other'] as FamilyRelationshipType[]).map((rel) => (
                          <option key={rel} value={rel}>{rel}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <select
                        value={m.gender}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            others: p.others.map((x) =>
                              x.tempId === m.tempId ? { ...x, gender: e.target.value as 'Male' | 'Female' | 'Unknown' } : x
                            ),
                          }))
                        }
                        className="h-10 px-2.5 text-xs bg-white border border-slate-200 rounded-xl"
                      >
                        <option value="Unknown">Gender?</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                      <select
                        value={m.ageClass}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            others: p.others.map((x) =>
                              x.tempId === m.tempId ? { ...x, ageClass: e.target.value as AgeClass } : x
                            ),
                          }))
                        }
                        className="h-10 px-2.5 text-xs bg-white border border-slate-200 rounded-xl"
                      >
                        <option value="Adult">Adult</option>
                        <option value="Teen">Teen</option>
                        <option value="Child">Child</option>
                      </select>
                      <input
                        type="date"
                        value={m.dateOfBirth}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            others: p.others.map((x) => (x.tempId === m.tempId ? { ...x, dateOfBirth: e.target.value } : x)),
                          }))
                        }
                        className="h-10 px-2.5 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                      <input
                        type="tel"
                        placeholder="Phone (opt.)"
                        value={m.phone}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            others: p.others.map((x) => (x.tempId === m.tempId ? { ...x, phone: e.target.value } : x)),
                          }))
                        }
                        className="h-10 px-2.5 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 4 — CHURCH INFORMATION */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">Church Information</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date Joined (Optional)</label>
                <input
                  type="date"
                  value={form.dateJoined}
                  onChange={(e) => setForm((p) => ({ ...p, dateJoined: e.target.value }))}
                  className="w-full h-11 px-3 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Previous Church (if transferred)</label>
                <input
                  type="text"
                  value={form.previousChurch}
                  onChange={(e) => setForm((p) => ({ ...p, previousChurch: e.target.value }))}
                  className="w-full h-11 px-3.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">Household Head Spiritual Milestones</div>
              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.head.waterBaptized}
                    onChange={(e) => setForm((p) => ({ ...p, head: { ...p.head, waterBaptized: e.target.checked } }))}
                    className="w-4 h-4 rounded"
                  />
                  Water Baptized
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.head.holyGhostBaptized}
                    onChange={(e) => setForm((p) => ({ ...p, head: { ...p.head, holyGhostBaptized: e.target.checked } }))}
                    className="w-4 h-4 rounded"
                  />
                  Holy Spirit Baptized
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.head.communicant}
                    onChange={(e) => setForm((p) => ({ ...p, head: { ...p.head, communicant: e.target.checked } }))}
                    className="w-4 h-4 rounded"
                  />
                  Communicant
                </label>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">Ministries / Auxiliaries</div>
              <div className="flex flex-wrap gap-2">
                {ministries.map((min) => {
                  const selected = form.ministryIds.includes(min.id);
                  return (
                    <button
                      key={min.id}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          ministryIds: selected
                            ? p.ministryIds.filter((id) => id !== min.id)
                            : [...p.ministryIds, min.id],
                        }))
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                        selected
                          ? 'bg-[#0B1B4F] text-white border-[#0B1B4F]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {min.code}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Pastoral Follow-Up Remarks</label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Any helpful context for pastoral care or follow-up"
                className="w-full p-3 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>
        )}

        {/* STEP 5 — REVIEW */}
        {step === 5 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900">Review Before Saving</h3>
            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Assembly</span>
                <span className="font-semibold text-slate-900 text-right">{selectedAssembly?.name}</span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Community / Address</span>
                <span className="font-medium text-slate-900 text-right">
                  {[form.community, form.residentialAddress].filter(Boolean).join(' · ') || 'Not entered'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">GPS</span>
                <span className="font-mono text-xs text-slate-900 text-right">
                  {form.gps ? `${form.gps.latitude}, ${form.gps.longitude}` : 'Not captured'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Household Head</span>
                <span className="font-semibold text-slate-900 text-right">
                  {form.head.fullName || 'Not entered (Incomplete)'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <span className="text-slate-500">Other Members</span>
                <span className="font-semibold text-slate-900 text-right">
                  {form.others.filter((o) => o.fullName.trim()).length}
                </span>
              </div>
            </div>
            {form.others.filter((o) => o.fullName.trim()).length > 0 && (
              <div className="bg-slate-50 rounded-xl p-3 space-y-1 text-xs text-slate-700">
                {form.others
                  .filter((o) => o.fullName.trim())
                  .map((o) => (
                    <div key={o.tempId} className="flex justify-between">
                      <span className="font-medium">{o.fullName}</span>
                      <span className="text-slate-500">{o.relationshipToHead} · {o.ageClass}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* STEP 6 — SAVED */}
        {step === 6 && savedSummary && (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900">Household Saved</h3>
            <p className="text-sm text-slate-600">
              Code <span className="font-mono font-semibold">{savedSummary.householdCode}</span> &middot;{' '}
              {savedSummary.memberCount} linked profile(s) &middot; {savedSummary.syncLabel}
            </p>
            <div className="pt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={startNew}
                className="h-11 px-5 bg-[#0B1B4F] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Register Next Household
              </button>
              <button
                type="button"
                onClick={() => setMode('hub')}
                className="h-11 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" /> Collection Hub
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('households')}
                className="h-11 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4" /> View Households
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation Buttons */}
      {step < 6 && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => void updateStep(Math.max(1, step - 1))}
            className="h-12 px-5 bg-white border border-slate-200 disabled:opacity-40 text-slate-800 text-sm font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => void updateStep(step + 1)}
              className="h-12 px-6 bg-[#0B1B4F] hover:bg-[#12307D] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleFinalSave()}
              className="h-12 px-6 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold rounded-xl inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Household
            </button>
          )}
        </div>
      )}
    </div>
  );
};
