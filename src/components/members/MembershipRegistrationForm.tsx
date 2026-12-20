import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  Home,
  Loader2,
  MapPin,
  Save,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storageService';
import {
  CORE_MEMBER_FIELD_KEYS,
  findDuplicateMembers,
  isFieldVisible,
} from '../../data/defaultMembershipForm';
import {
  autoFormatDmyInput,
  computeAgeFromIso,
  formatIsoToDmy,
  getTodayIso,
  parseDmyToIso,
  validateDmyDate,
} from '../../lib/dateUtils';
import { generateBlankMembershipFormPdf, generateMemberRegistrationPdf } from '../../services/pdfGenerator';
import { RELATIONSHIP_OPTIONS } from '../../lib/relationshipUtils';
import {
  FamilyRelationshipType,
  GpsLocation,
  Household,
  Member,
  MemberRelationshipType,
  MembershipDraft,
  MembershipFormField,
  MembershipStatus,
  MemberType,
} from '../../types/chms';
import { useToast } from '../common/ToastProvider';

const RELATIONSHIPS: FamilyRelationshipType[] = [
  'Head',
  'Husband',
  'Wife',
  'Father',
  'Mother',
  'Son',
  'Daughter',
  'Brother',
  'Sister',
  'Guardian',
  'Dependent',
  'Relative',
  'Other',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface MembershipRegistrationFormProps {
  editingMember?: Member | null;
  initialDraft?: MembershipDraft | null;
  defaultHouseholdId?: string;
  defaultMemberType?: MemberType;
  onSaved?: (member: Member, household?: Household | null) => void;
  onCancel?: () => void;
}

function buildInitialValues(
  member?: Member | null,
  draft?: MembershipDraft | null,
  defaultMemberType?: MemberType
): Record<string, unknown> {
  if (draft?.values && Object.keys(draft.values).length > 0) {
    return { ...draft.values };
  }
  if (!member) {
    return {
      memberType: defaultMemberType || 'Member',
      holyGhostBaptized: 'No',
      waterBaptized: 'No',
      dedicated: 'No',
      communicant: 'No',
    };
  }
  const splitParts = (member.fullName || '').trim().split(/\s+/);
  const derivedFirst = member.firstName || splitParts[0] || '';
  const derivedLast =
    member.lastName || (splitParts.length > 1 ? splitParts[splitParts.length - 1] : '');
  const derivedMiddle =
    member.middleName ||
    (splitParts.length > 2 ? splitParts.slice(1, -1).join(' ') : '');

  return {
    ...(member.customFields || {}),
    gender: member.gender && member.gender !== 'Unknown' ? member.gender : '',
    firstName: derivedFirst,
    middleName: derivedMiddle,
    lastName: derivedLast,
    dateOfBirth: formatIsoToDmy(member.dateOfBirth),
    placeOfBirth: member.placeOfBirth || '',
    hometown: member.hometown || '',
    memberType:
      member.memberType ||
      (member.membershipStatus === 'New Convert' ? 'New Convert' : 'Member'),
    maritalStatus: member.maritalStatus || '',
    occupation: member.occupation || '',
    educationLevel: member.educationLevel || '',
    educationOther: member.educationOther || '',
    phone: member.phone || '',
    alternatePhone: member.alternatePhone || '',
    email: member.email || '',
    gpsAddress: member.gpsAddress || '',
    digitalAddress: member.digitalAddress || '',
    addressLine1: member.addressLine1 || member.address || '',
    streetName: member.streetName || '',
    cityTown: member.cityTown || '',
    community: member.community || '',
    dateConverted: formatIsoToDmy(member.dateConverted),
    dateJoined: formatIsoToDmy(member.dateJoined),
    previousChurch: member.previousChurch || '',
    holyGhostBaptized: member.holyGhostBaptized ? 'Yes' : 'No',
    holySpiritBaptismDate: formatIsoToDmy(member.holySpiritBaptismDate),
    waterBaptized: member.waterBaptized ? 'Yes' : 'No',
    dateBaptized: formatIsoToDmy(member.dateBaptized),
    waterBaptismPlace: member.waterBaptismPlace || '',
    waterBaptismDistrictOrChurch: member.waterBaptismDistrictOrChurch || '',
    waterBaptismMinister: member.waterBaptismMinister || '',
    dedicated:
      member.dedicated === true ? 'Yes' : member.dedicated === false ? 'No' : '',
    dedicationDate: formatIsoToDmy(member.dedicationDate),
    dedicationMinister: member.dedicationMinister || '',
    dedicationChurch: member.dedicationChurch || '',
    communicant: member.communicant ? 'Yes' : 'No',
    emergencyContactName: member.emergencyContactName || '',
    emergencyContactPhone: member.emergencyContactPhone || '',
    pastoralNotes: member.pastoralNotes || '',
  };
}

export const MembershipRegistrationForm: React.FC<MembershipRegistrationFormProps> = ({
  editingMember,
  initialDraft,
  defaultHouseholdId,
  defaultMemberType,
  onSaved,
  onCancel,
}) => {
  const { currentUser, effectiveAssemblyId } = useAuth();
  const { notify } = useToast();

  const config = useMemo(() => storageService.getMembershipFormConfig(), []);
  const assemblies = useMemo(() => storageService.getAssemblies(), []);
  const allHouseholds = useMemo(() => storageService.getHouseholds(), []);
  const allMembers = useMemo(() => storageService.getMembers(), []);
  const settings = useMemo(() => storageService.getSettings(), []);

  const [draftId] = useState<string>(
    () => initialDraft?.id || `mdraft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  );
  const [assemblyId, setAssemblyId] = useState<string>(
    editingMember?.localAssemblyId ||
      initialDraft?.assemblyId ||
      effectiveAssemblyId ||
      assemblies[0]?.id ||
      'loc-buoho-central'
  );
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    buildInitialValues(editingMember, initialDraft, defaultMemberType)
  );
  const [gpsLocation, setGpsLocation] = useState<GpsLocation | undefined>(
    editingMember?.gps
  );
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Household linking state
  const initialHouseholdId = editingMember?.householdId || initialDraft?.householdId || defaultHouseholdId || '';
  const [householdMode, setHouseholdMode] = useState<'none' | 'existing' | 'new'>(
    initialHouseholdId ? 'existing' : 'none'
  );
  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string>(initialHouseholdId);
  const [relationshipToHead, setRelationshipToHead] = useState<FamilyRelationshipType>(
    editingMember?.relationshipToHead || (initialHouseholdId ? 'Relative' : 'Head')
  );
  const [useHouseholdAddress, setUseHouseholdAddress] = useState<boolean>(true);
  const [newHousehold, setNewHousehold] = useState({
    name: '',
    community: '',
    residentialAddress: '',
    digitalAddress: '',
    landmark: '',
  });
  const [pendingFamilyLinks, setPendingFamilyLinks] = useState<
    { relatedMemberId: string; relationshipType: MemberRelationshipType }[]
  >([]);
  const [quickLinkMemberId, setQuickLinkMemberId] = useState('');
  const [quickLinkType, setQuickLinkType] = useState<MemberRelationshipType>('Father');

  // Steps: form | review | success
  const [step, setStep] = useState<'form' | 'review' | 'success'>('form');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [duplicateWarnings, setDuplicateWarnings] = useState<
    { member: Member; reasons: string[] }[]
  >([]);
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedOutcome, setSavedOutcome] = useState<{
    member: Member;
    household: Household | null;
    mode: 'firestore' | 'local';
    warning?: string;
  } | null>(null);

  const selectedAssembly = assemblies.find((a) => a.id === assemblyId) || assemblies[0];
  const assemblyHouseholds = useMemo(
    () => allHouseholds.filter((h) => !h.isDraft && h.localAssemblyId === assemblyId),
    [allHouseholds, assemblyId]
  );
  const linkedHousehold = useMemo(
    () => allHouseholds.find((h) => h.id === selectedHouseholdId) || null,
    [allHouseholds, selectedHouseholdId]
  );
  const existingHouseholdMembers = useMemo(
    () =>
      linkedHousehold
        ? allMembers.filter(
            (m) => m.householdId === linkedHousehold.id && m.id !== editingMember?.id
          )
        : [],
    [allMembers, linkedHousehold, editingMember?.id]
  );
  const assemblyMembersForLinking = useMemo(
    () =>
      allMembers.filter(
        (m) => m.localAssemblyId === assemblyId && m.id !== editingMember?.id
      ),
    [allMembers, assemblyId, editingMember?.id]
  );

  const sortedSections = useMemo(
    () => [...config.sections].filter((s) => !s.hidden).sort((a, b) => a.order - b.order),
    [config.sections]
  );

  const setFieldValue = (key: string, val: unknown) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSelectExistingHousehold = (id: string) => {
    setSelectedHouseholdId(id);
    const h = allHouseholds.find((x) => x.id === id);
    if (h && useHouseholdAddress) {
      setValues((prev) => ({
        ...prev,
        addressLine1: prev.addressLine1 || h.residentialAddress || '',
        community: prev.community || h.community || '',
        digitalAddress: prev.digitalAddress || h.digitalAddress || '',
      }));
      if (h.gps && !gpsLocation) {
        setGpsLocation(h.gps);
      }
    }
  };

  const captureGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Device GPS location is not supported on this browser.');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc: GpsLocation = {
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracy: pos.coords.accuracy ? Math.round(pos.coords.accuracy) : undefined,
          capturedAt: new Date().toISOString(),
        };
        setGpsLocation(loc);
        setValues((prev) => ({
          ...prev,
          gpsAddress: prev.gpsAddress || `${loc.latitude}, ${loc.longitude}`,
        }));
        setGpsLoading(false);
        notify('GPS coordinates captured.', 'success');
      },
      (err) => {
        setGpsLoading(false);
        setGpsError(
          err.code === 1
            ? 'Location permission denied. Please allow location access on your device.'
            : 'Unable to acquire GPS signal. Move to an open area and try again.'
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const validateAll = (): boolean => {
    const nextErrors: Record<string, string> = {};

    for (const sec of sortedSections) {
      for (const field of sec.fields) {
        if (!isFieldVisible(field, values)) continue;
        const raw = values[field.key];
        const str = raw == null ? '' : String(raw).trim();

        if (field.required) {
          if (field.type === 'gps') {
            if (!gpsLocation && !linkedHousehold?.gps) {
              nextErrors[field.key] = `${field.label} is required.`;
            }
          } else if (field.type === 'checkbox') {
            if (raw !== true && str !== 'Yes' && str !== 'true') {
              nextErrors[field.key] = `${field.label} is required.`;
            }
          } else if (!str) {
            nextErrors[field.key] = `${field.label} is required.`;
          }
        }

        if (str && field.type === 'email' && !EMAIL_RE.test(str)) {
          nextErrors[field.key] = 'Please enter a valid email address.';
        }

        if (str && field.type === 'date') {
          const check = validateDmyDate(str, {
            disallowFuture: field.key === 'dateOfBirth' || field.key === 'dateConverted' || field.key === 'dateJoined',
            label: field.label,
          });
          if (!check.valid && check.error) {
            nextErrors[field.key] = check.error;
          }
        }

        if (
          field.allowOther &&
          field.otherFieldKey &&
          str === 'Other' &&
          !String(values[field.otherFieldKey] || '').trim()
        ) {
          // Optional helper: encourage specifying when Other is selected
          nextErrors[field.otherFieldKey] = 'Please specify the qualification.';
        }
      }
    }

    if (householdMode === 'new' && !newHousehold.name.trim()) {
      nextErrors['__householdName'] = 'Please enter a name for the new household.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAll()) {
      notify('Please correct the highlighted fields before continuing.', 'error');
      return;
    }

    const firstName = String(values.firstName || '').trim();
    const middleName = String(values.middleName || '').trim();
    const lastName = String(values.lastName || '').trim();
    const dobIso = parseDmyToIso(String(values.dateOfBirth || '')) || undefined;
    const phone = String(values.phone || '').trim();

    const matches = findDuplicateMembers(allMembers, {
      excludeId: editingMember?.id,
      localAssemblyId: assemblyId,
      firstName,
      middleName,
      lastName,
      phone,
      dateOfBirthIso: dobIso,
    });
    setDuplicateWarnings(matches);
    setAllowDuplicate(false);
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDraft = async () => {
    const first = String(values.firstName || '').trim();
    const last = String(values.lastName || '').trim();
    const displayName = [first, last].filter(Boolean).join(' ') || 'Untitled Registration Draft';
    const draft: MembershipDraft = {
      id: draftId,
      memberId: editingMember?.id,
      householdId: householdMode === 'existing' ? selectedHouseholdId || undefined : undefined,
      assemblyId,
      assemblyName: selectedAssembly?.name || '',
      displayName,
      values,
      createdAt: initialDraft?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      recordedByUserId: currentUser?.id || 'system',
      recordedByName: currentUser?.name || 'User',
    };
    const res = await storageService.saveMembershipDraft(draft);
    notify(
      res.mode === 'firestore'
        ? `Draft "${displayName}" saved to Firestore.`
        : `Draft "${displayName}" saved locally on this device.`,
      'success'
    );
  };

  const handleConfirmSave = async () => {
    if (duplicateWarnings.length > 0 && !allowDuplicate) {
      notify('Please confirm you want to proceed despite potential duplicate warning.', 'error');
      return;
    }

    setSaving(true);
    try {
      let finalHousehold: Household | null =
        householdMode === 'existing' ? linkedHousehold : null;

      if (householdMode === 'new' && newHousehold.name.trim()) {
        const hhCode = `HH-${(selectedAssembly?.code || 'CH').slice(0, 4).toUpperCase()}-${String(
          allHouseholds.length + 1
        ).padStart(3, '0')}`;
        const now = new Date().toISOString();
        const createdHh: Household = {
          id: `hh-${Date.now().toString(36)}`,
          householdCode: hhCode,
          name: newHousehold.name.trim(),
          districtId: selectedAssembly?.districtId || 'dist-buoho',
          localAssemblyId: assemblyId,
          localAssemblyName: selectedAssembly?.name || '',
          community: newHousehold.community.trim() || String(values.community || ''),
          residentialAddress:
            newHousehold.residentialAddress.trim() || String(values.addressLine1 || ''),
          digitalAddress:
            newHousehold.digitalAddress.trim() || String(values.digitalAddress || '') || undefined,
          landmark: newHousehold.landmark.trim() || undefined,
          gps: gpsLocation,
          primaryPhone: String(values.phone || '').trim() || undefined,
          verificationStatus: 'Unverified',
          syncStatus: 'saved_local',
          dataOrigin: 'field_collection',
          recordedByUserId: currentUser?.id || 'system',
          recordedByName: currentUser?.name || 'User',
          createdAt: now,
          updatedAt: now,
        };
        storageService.saveHousehold(createdHh, currentUser);
        finalHousehold = createdHh;
      }

      const firstName = String(values.firstName || '').trim();
      const middleName = String(values.middleName || '').trim();
      const lastName = String(values.lastName || '').trim();
      const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ') || editingMember?.fullName || 'Unnamed Member';

      const memberType: MemberType =
        values.memberType === 'New Convert' ? 'New Convert' : 'Member';

      const membershipStatus: MembershipStatus =
        editingMember &&
        editingMember.membershipStatus !== 'Full Member' &&
        editingMember.membershipStatus !== 'New Convert'
          ? editingMember.membershipStatus
          : memberType === 'New Convert'
          ? 'New Convert'
          : 'Full Member';

      const dobIso = parseDmyToIso(String(values.dateOfBirth || '')) || undefined;
      const age = computeAgeFromIso(dobIso);
      const ageClass: Member['ageClass'] =
        age !== undefined ? (age < 13 ? 'Child' : age < 18 ? 'Teen' : 'Adult') : editingMember?.ageClass || 'Adult';

      const hsBaptized = values.holyGhostBaptized === 'Yes' || values.holyGhostBaptized === true;
      const waterBaptized = values.waterBaptized === 'Yes' || values.waterBaptized === true;
      const dedicatedVal =
        values.dedicated === 'Yes' || values.dedicated === true
          ? true
          : values.dedicated === 'No' || values.dedicated === false
          ? false
          : undefined;
      const communicantVal = values.communicant === 'Yes' || values.communicant === true;

      // Collect any custom configured fields separately so schema evolution never loses history
      const customFields: Record<string, unknown> = { ...(editingMember?.customFields || {}) };
      for (const sec of config.sections) {
        for (const f of sec.fields) {
          if (!CORE_MEMBER_FIELD_KEYS.has(f.key) && values[f.key] !== undefined) {
            customFields[f.key] = values[f.key];
          }
          if (f.allowOther && f.otherFieldKey && !CORE_MEMBER_FIELD_KEYS.has(f.otherFieldKey) && values[f.otherFieldKey] !== undefined) {
            customFields[f.otherFieldKey] = values[f.otherFieldKey];
          }
        }
      }

      const resolvedAddressLine1 =
        (householdMode === 'existing' && useHouseholdAddress && finalHousehold?.residentialAddress) ||
        String(values.addressLine1 || '').trim() ||
        '';
      const resolvedCommunity =
        (householdMode === 'existing' && useHouseholdAddress && finalHousehold?.community) ||
        String(values.community || '').trim() ||
        undefined;
      const resolvedDigital =
        (householdMode === 'existing' && useHouseholdAddress && finalHousehold?.digitalAddress) ||
        String(values.digitalAddress || '').trim() ||
        undefined;
      const resolvedGps =
        gpsLocation ||
        (householdMode === 'existing' && useHouseholdAddress ? finalHousehold?.gps : undefined);

      const composedAddress = [
        resolvedAddressLine1,
        String(values.streetName || '').trim(),
        resolvedCommunity,
        String(values.cityTown || '').trim(),
      ]
        .filter(Boolean)
        .join(', ');

      const now = new Date().toISOString();
      const memberPayload: Member = {
        ...(editingMember || {}),
        id: editingMember?.id || `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        memberCode:
          editingMember?.memberCode ||
          `MEM-${(selectedAssembly?.code || 'CH').slice(0, 4).toUpperCase()}-${String(allMembers.length + 1).padStart(4, '0')}`,
        fullName,
        firstName,
        middleName: middleName || undefined,
        lastName,
        gender:
          values.gender === 'Male' || values.gender === 'Female'
            ? values.gender
            : editingMember?.gender || 'Unknown',
        dateOfBirth: dobIso,
        placeOfBirth: String(values.placeOfBirth || '').trim() || undefined,
        hometown: String(values.hometown || '').trim() || undefined,
        approximateAge: age ?? editingMember?.approximateAge,
        phone: String(values.phone || '').trim(),
        alternatePhone: String(values.alternatePhone || '').trim() || undefined,
        email: String(values.email || '').trim() || undefined,
        householdId: finalHousehold?.id,
        relationshipToHead: finalHousehold ? relationshipToHead : undefined,
        localAssemblyId: assemblyId,
        localAssemblyName: selectedAssembly?.name || '',
        districtId: selectedAssembly?.districtId || 'dist-buoho',
        memberType,
        membershipStatus,
        ageClass,
        dateConverted: parseDmyToIso(String(values.dateConverted || '')) || undefined,
        dateJoined: parseDmyToIso(String(values.dateJoined || '')) || '',
        previousChurch: String(values.previousChurch || '').trim() || undefined,
        address: composedAddress || resolvedAddressLine1,
        addressLine1: resolvedAddressLine1 || undefined,
        streetName: String(values.streetName || '').trim() || undefined,
        cityTown: String(values.cityTown || '').trim() || undefined,
        community: resolvedCommunity,
        digitalAddress: resolvedDigital,
        gpsAddress: String(values.gpsAddress || '').trim() || undefined,
        gps: resolvedGps,
        educationLevel: String(values.educationLevel || '').trim() || undefined,
        educationOther:
          String(values.educationLevel || '') === 'Other'
            ? String(values.educationOther || '').trim() || undefined
            : undefined,
        occupation: String(values.occupation || '').trim() || undefined,
        maritalStatus: String(values.maritalStatus || '').trim() || undefined,
        holyGhostBaptized: hsBaptized,
        holySpiritBaptismDate: hsBaptized
          ? parseDmyToIso(String(values.holySpiritBaptismDate || '')) || undefined
          : undefined,
        waterBaptized,
        dateBaptized: waterBaptized
          ? parseDmyToIso(String(values.dateBaptized || '')) || undefined
          : undefined,
        waterBaptismPlace: waterBaptized
          ? String(values.waterBaptismPlace || '').trim() || undefined
          : undefined,
        waterBaptismDistrictOrChurch: waterBaptized
          ? String(values.waterBaptismDistrictOrChurch || '').trim() || undefined
          : undefined,
        waterBaptismMinister: waterBaptized
          ? String(values.waterBaptismMinister || '').trim() || undefined
          : undefined,
        dedicated: dedicatedVal,
        dedicationDate:
          dedicatedVal === true
            ? parseDmyToIso(String(values.dedicationDate || '')) || undefined
            : undefined,
        dedicationMinister:
          dedicatedVal === true
            ? String(values.dedicationMinister || '').trim() || undefined
            : undefined,
        dedicationChurch:
          dedicatedVal === true
            ? String(values.dedicationChurch || '').trim() || undefined
            : undefined,
        communicant: communicantVal,
        emergencyContactName: String(values.emergencyContactName || '').trim() || undefined,
        emergencyContactPhone: String(values.emergencyContactPhone || '').trim() || undefined,
        pastoralNotes: String(values.pastoralNotes || '').trim() || undefined,
        customFields,
        formConfigVersion: config.version,
        isDraft: false,
        verificationStatus: editingMember?.verificationStatus || 'Unverified',
        syncStatus: 'saved_local',
        dataOrigin: editingMember?.dataOrigin || 'field_collection',
        recordedBy: editingMember?.recordedBy || currentUser?.name || 'User',
        createdAt: editingMember?.createdAt || now,
        updatedAt: now,
      };

      const outcome = await storageService.saveMemberWithConfirmation(
        memberPayload,
        Boolean(editingMember),
        currentUser
      );

      // Ensure HouseholdMemberLink stays synced
      if (finalHousehold) {
        storageService.saveHouseholdLink({
          id: `hml-${finalHousehold.id}-${outcome.member.id}`,
          householdId: finalHousehold.id,
          memberId: outcome.member.id,
          relationshipToHead,
          isHead: relationshipToHead === 'Head',
          createdAt: now,
        });
      }

      // Persist any queued relational family links (single authoritative row per pair)
      if (pendingFamilyLinks.length > 0) {
        for (const qLink of pendingFamilyLinks) {
          await storageService.saveMemberRelationshipWithConfirmation(
            {
              districtId: outcome.member.districtId,
              localAssemblyId: outcome.member.localAssemblyId,
              personId: outcome.member.id,
              relatedMemberId: qLink.relatedMemberId,
              relationshipType: qLink.relationshipType,
            },
            currentUser
          );
        }
      }

      // Remove completed draft if this started from a draft
      if (initialDraft) {
        await storageService.deleteMembershipDraft(initialDraft.id);
      }

      setSavedOutcome({
        member: outcome.member,
        household: finalHousehold,
        mode: outcome.mode,
        warning: outcome.ok ? undefined : outcome.error,
      });
      setStep('success');
      if (onSaved) onSaved(outcome.member, finalHousehold);
    } finally {
      setSaving(false);
    }
  };

  const resetForAnotherInHousehold = (hh: Household | null) => {
    setValues(buildInitialValues(null, null, 'Member'));
    setErrors({});
    setDuplicateWarnings([]);
    setAllowDuplicate(false);
    setPendingFamilyLinks([]);
    setQuickLinkMemberId('');
    setSavedOutcome(null);
    if (hh) {
      setHouseholdMode('existing');
      setSelectedHouseholdId(hh.id);
      setRelationshipToHead('Relative');
      setUseHouseholdAddress(true);
      setGpsLocation(hh.gps);
    }
    setStep('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderFieldInput = (field: MembershipFormField) => {
    const raw = values[field.key];
    const strVal = raw == null ? '' : String(raw);
    const err = errors[field.key];

    const isAddressFieldLinked =
      householdMode === 'existing' &&
      useHouseholdAddress &&
      Boolean(linkedHousehold) &&
      (field.key === 'addressLine1' ||
        field.key === 'community' ||
        field.key === 'digitalAddress');

    const linkedFallback = isAddressFieldLinked
      ? field.key === 'addressLine1'
        ? linkedHousehold?.residentialAddress
        : field.key === 'community'
        ? linkedHousehold?.community
        : linkedHousehold?.digitalAddress
      : undefined;

    if (field.type === 'gps') {
      const displayGps = gpsLocation || (useHouseholdAddress ? linkedHousehold?.gps : undefined);
      return (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={captureGps}
              disabled={gpsLoading}
              className="h-11 px-4 rounded-xl bg-[#12307D] hover:bg-[#0B1B4F] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {gpsLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MapPin className="w-4 h-4 text-[#F8C300]" />
              )}
              {gpsLoading ? 'Capturing GPS...' : 'Capture Device GPS'}
            </button>
            {displayGps && (
              <span className="text-xs font-mono bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-2 rounded-xl">
                {displayGps.latitude.toFixed(6)}, {displayGps.longitude.toFixed(6)}
                {displayGps.accuracy ? ` (±${displayGps.accuracy}m)` : ''}
              </span>
            )}
          </div>
          {gpsError && <p className="text-xs text-rose-600">{gpsError}</p>}
          {err && <p className="text-xs text-rose-600">{err}</p>}
        </div>
      );
    }

    if (field.type === 'yes_no') {
      return (
        <div className="grid grid-cols-2 gap-2">
          {['Yes', 'No'].map((opt) => {
            const active = strVal === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setFieldValue(field.key, opt)}
                className={`h-11 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1B4F] border-[#0B1B4F] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      );
    }

    if (field.type === 'multiple_choice') {
      return (
        <div className="flex flex-wrap gap-2">
          {(field.options || []).map((opt) => {
            const active = strVal === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setFieldValue(field.key, opt)}
                className={`min-h-[44px] flex-1 min-w-[110px] px-3.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B1B4F] border-[#0B1B4F] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      );
    }

    if (field.type === 'dropdown') {
      return (
        <div className="space-y-2">
          <select
            value={strVal}
            onChange={(e) => setFieldValue(field.key, e.target.value)}
            className={`w-full h-11 px-3 border rounded-xl text-sm bg-white ${
              err ? 'border-rose-400' : 'border-slate-200'
            }`}
          >
            <option value="">Select {field.label}</option>
            {(field.options || []).map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
          {field.allowOther && field.otherFieldKey && strVal === 'Other' && (
            <div>
              <input
                value={String(values[field.otherFieldKey] || '')}
                onChange={(e) => setFieldValue(field.otherFieldKey!, e.target.value)}
                placeholder={field.otherLabel || 'Specify qualification'}
                className={`w-full h-11 px-3 border rounded-xl text-sm ${
                  errors[field.otherFieldKey] ? 'border-rose-400' : 'border-slate-200'
                }`}
              />
              {errors[field.otherFieldKey] && (
                <p className="text-xs text-rose-600 mt-1">{errors[field.otherFieldKey]}</p>
              )}
            </div>
          )}
        </div>
      );
    }

    if (field.type === 'date') {
      const isoForPicker = parseDmyToIso(strVal) || '';
      const maxDate =
        field.key === 'dateOfBirth' || field.key === 'dateConverted' || field.key === 'dateJoined'
          ? getTodayIso()
          : undefined;
      return (
        <div className="relative flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            placeholder="DD/MM/YYYY"
            maxLength={10}
            value={strVal}
            onChange={(e) => setFieldValue(field.key, autoFormatDmyInput(e.target.value))}
            className={`flex-1 h-11 px-3 border rounded-xl text-sm font-mono ${
              err ? 'border-rose-400' : 'border-slate-200'
            }`}
          />
          <label
            className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center cursor-pointer relative overflow-hidden"
            title="Pick date from calendar"
          >
            <Calendar className="w-4 h-4 text-[#12307D]" />
            <input
              type="date"
              max={maxDate}
              value={isoForPicker}
              onChange={(e) => {
                if (e.target.value) setFieldValue(field.key, formatIsoToDmy(e.target.value));
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
              aria-label={`Choose ${field.label}`}
            />
          </label>
        </div>
      );
    }

    if (field.type === 'checkbox') {
      const checked = raw === true || strVal === 'Yes' || strVal === 'true';
      return (
        <label className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setFieldValue(field.key, e.target.checked)}
            className="w-4 h-4"
          />
          <span className="text-sm text-slate-700">{field.helpText || 'Yes'}</span>
        </label>
      );
    }

    if (field.type === 'long_text') {
      return (
        <textarea
          rows={3}
          value={strVal}
          placeholder={field.placeholder}
          onChange={(e) => setFieldValue(field.key, e.target.value)}
          className={`w-full px-3 py-2.5 border rounded-xl text-sm ${
            err ? 'border-rose-400' : 'border-slate-200'
          }`}
        />
      );
    }

    return (
      <input
        type={
          field.type === 'number'
            ? 'number'
            : field.type === 'email'
            ? 'email'
            : field.type === 'phone'
            ? 'tel'
            : 'text'
        }
        value={isAddressFieldLinked && !strVal ? linkedFallback || '' : strVal}
        disabled={isAddressFieldLinked && Boolean(linkedFallback)}
        placeholder={field.placeholder}
        onChange={(e) => setFieldValue(field.key, e.target.value)}
        className={`w-full h-11 px-3 border rounded-xl text-sm disabled:bg-slate-50 disabled:text-slate-600 ${
          err ? 'border-rose-400' : 'border-slate-200'
        }`}
      />
    );
  };

  // SUCCESS SCREEN
  if (step === 'success' && savedOutcome) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="bg-[#0B1B4F] border-b-4 border-[#F8C300] p-6 text-center text-white">
          <CheckCircle2 className="w-12 h-12 text-[#F8C300] mx-auto mb-2" />
          <h2 className="text-lg font-extrabold">
            {editingMember ? 'Member Record Updated' : 'Membership Registration Saved'}
          </h2>
          <p className="text-xs text-slate-200 mt-1">
            {savedOutcome.member.fullName} • {savedOutcome.member.localAssemblyName}
          </p>
        </div>
        <div className="p-6 space-y-4 text-sm">
          <div
            className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
              savedOutcome.mode === 'firestore'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : savedOutcome.warning
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            {savedOutcome.mode === 'firestore' ? (
              <span>
                <strong>Confirmed in Database:</strong> Record was written and confirmed in Firestore.
              </span>
            ) : savedOutcome.warning ? (
              <span>
                <strong>Saved Locally (Pending Sync):</strong> Database returned &ldquo;{savedOutcome.warning}&rdquo;. The record is queued locally and will not be lost.
              </span>
            ) : (
              <span>
                <strong>Saved Locally:</strong> Record is safely stored in this browser&apos;s CHMS storage (offline / local mode).
              </span>
            )}
          </div>

          {savedOutcome.household && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
              Linked Household: <strong>{savedOutcome.household.name}</strong> ({savedOutcome.household.householdCode})
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() =>
                generateMemberRegistrationPdf(savedOutcome.member, savedOutcome.household, config)
              }
              className="h-11 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-[#12307D]" /> Download Member PDF
            </button>
            {!editingMember && (
              <button
                type="button"
                onClick={() => resetForAnotherInHousehold(savedOutcome.household)}
                className="h-11 px-4 rounded-xl bg-[#12307D] hover:bg-[#0B1B4F] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-[#F8C300]" />
                {savedOutcome.household ? 'Add Another Family Member' : 'Register Another Member'}
              </button>
            )}
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </div>
    );
  }

  // FINAL REVIEW SCREEN
  if (step === 'review') {
    return (
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="bg-[#0B1B4F] border-b-4 border-[#F8C300] px-5 py-4 text-white flex items-center gap-3">
          <ClipboardCheck className="w-7 h-7 text-[#F8C300] shrink-0" />
          <div>
            <h2 className="text-base font-extrabold">Review Before Saving</h2>
            <p className="text-[11px] text-slate-300">
              Please verify all information below before confirming registration.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {duplicateWarnings.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
              <div className="flex items-start gap-2 text-amber-900">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-bold text-sm">Possible Duplicate Member Detected</div>
                  <p className="mt-0.5">
                    Similar record(s) already exist in {selectedAssembly?.name}:
                  </p>
                  <ul className="list-disc ml-4 mt-1 space-y-0.5">
                    {duplicateWarnings.map((d) => (
                      <li key={d.member.id}>
                        <strong>{d.member.fullName}</strong> ({d.member.phone || 'No phone'}) — {d.reasons.join(', ')}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-950 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={allowDuplicate}
                  onChange={(e) => setAllowDuplicate(e.target.checked)}
                />
                I have verified this is a different person — continue saving
              </label>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-slate-500">Assembly:</span>{' '}
              <strong className="text-slate-900">{selectedAssembly?.name}</strong>
            </div>
            <div>
              <span className="text-slate-500">Household:</span>{' '}
              <strong className="text-slate-900">
                {householdMode === 'existing' && linkedHousehold
                  ? `${linkedHousehold.name} (${relationshipToHead})`
                  : householdMode === 'new' && newHousehold.name
                  ? `New: ${newHousehold.name} (${relationshipToHead})`
                  : 'Not linked'}
              </strong>
            </div>
          </div>

          {sortedSections.map((sec) => {
            const fields = [...sec.fields]
              .filter((f) => isFieldVisible(f, values))
              .sort((a, b) => a.order - b.order);
            if (fields.length === 0) return null;
            return (
              <div key={sec.id} className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#12307D] border-b border-slate-200 pb-1">
                  {sec.title}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                  {fields.map((f) => {
                    let display = '—';
                    if (f.type === 'gps') {
                      const g = gpsLocation || (useHouseholdAddress ? linkedHousehold?.gps : undefined);
                      display = g ? `${g.latitude.toFixed(6)}, ${g.longitude.toFixed(6)}` : '—';
                    } else {
                      const v = values[f.key];
                      display = v === true ? 'Yes' : v === false ? 'No' : v ? String(v) : '—';
                      if (f.allowOther && f.otherFieldKey && display === 'Other' && values[f.otherFieldKey]) {
                        display = `Other — ${String(values[f.otherFieldKey])}`;
                      }
                    }
                    return (
                      <div key={f.id} className="flex justify-between gap-3 py-1 border-b border-slate-100">
                        <span className="text-slate-500">{f.label}</span>
                        <span className="font-semibold text-slate-900 text-right">{display}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-col-reverse sm:flex-row justify-between gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="h-11 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Edit
            </button>
            <button
              type="button"
              disabled={saving || (duplicateWarnings.length > 0 && !allowDuplicate)}
              onClick={() => void handleConfirmSave()}
              className="h-11 px-6 rounded-xl bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Saving...' : editingMember ? 'Confirm & Update Member' : 'Confirm & Save Registration'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // MAIN FORM
  return (
    <form
      onSubmit={handleProceedToReview}
      className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm"
    >
      {/* Official Header */}
      <div className="bg-[#0B1B4F] border-b-4 border-[#F8C300] px-4 sm:px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={settings.logoUrl || '/assets/aistudio/buoho_central_logo_3768320d.jpg'}
            alt="The Church of Pentecost logo"
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover bg-white p-0.5 shrink-0"
          />
          <div>
            <div className="text-[11px] font-bold tracking-widest text-[#F8C300]">
              {config.organizationTitle}
            </div>
            <h2 className="text-base sm:text-xl font-extrabold leading-tight">
              {config.formTitle}
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {settings.areaName} • {settings.districtName} • Form v{config.version}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => generateBlankMembershipFormPdf(config)}
          className="h-9 px-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <FileDown className="w-3.5 h-3.5 text-[#F8C300]" /> Blank PDF
        </button>
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        <p className="text-xs italic text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 leading-relaxed">
          {config.introText}
        </p>

        {/* Assembly & Household Linking Block */}
        <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 space-y-3.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B1B4F] uppercase tracking-wider">
            <Home className="w-4 h-4 text-[#12307D]" />
            Assembly &amp; Household Link
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Local Assembly <span className="text-rose-600">*</span>
              </label>
              <select
                value={assemblyId}
                onChange={(e) => setAssemblyId(e.target.value)}
                disabled={Boolean(effectiveAssemblyId && currentUser?.role !== 'superadmin' && !editingMember)}
                className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm bg-white disabled:bg-slate-100"
              >
                {assemblies.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Household Option
              </label>
              <select
                value={householdMode}
                onChange={(e) => setHouseholdMode(e.target.value as 'none' | 'existing' | 'new')}
                className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm bg-white"
              >
                <option value="none">No household linked yet</option>
                <option value="existing">Link to existing household</option>
                <option value="new">Create new household</option>
              </select>
            </div>
          </div>

          {householdMode === 'existing' && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Household
                  </label>
                  <select
                    value={selectedHouseholdId}
                    onChange={(e) => handleSelectExistingHousehold(e.target.value)}
                    className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm bg-white"
                  >
                    <option value="">Choose household...</option>
                    {assemblyHouseholds.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.householdCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Relationship to Head
                  </label>
                  <select
                    value={relationshipToHead}
                    onChange={(e) => setRelationshipToHead(e.target.value as FamilyRelationshipType)}
                    className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm bg-white"
                  >
                    {RELATIONSHIPS.map((rel) => (
                      <option key={rel} value={rel}>{rel}</option>
                    ))}
                  </select>
                </div>
              </div>
              {linkedHousehold && (
                <div className="p-3 rounded-xl bg-white border border-blue-200 text-xs text-slate-700 space-y-2">
                  <div className="font-semibold text-[#0B1B4F]">
                    Linked: {linkedHousehold.name} • {linkedHousehold.community || linkedHousehold.residentialAddress}
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useHouseholdAddress}
                      onChange={(e) => setUseHouseholdAddress(e.target.checked)}
                    />
                    Reuse this household&apos;s address, digital address &amp; GPS (avoid duplicate entry)
                  </label>
                  {existingHouseholdMembers.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <div className="text-[11px] font-semibold text-slate-600 mb-1.5">
                        Existing members in this household ({existingHouseholdMembers.length}):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {existingHouseholdMembers.map((em) => (
                          <button
                            key={em.id}
                            type="button"
                            onClick={() => {
                              setQuickLinkMemberId(em.id);
                              if (!pendingFamilyLinks.some((x) => x.relatedMemberId === em.id)) {
                                setPendingFamilyLinks((prev) => [
                                  ...prev,
                                  { relatedMemberId: em.id, relationshipType: quickLinkType },
                                ]);
                              }
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-blue-100 text-[11px] text-slate-800 cursor-pointer"
                            title="Click to add quick family link"
                          >
                            + {em.fullName} ({em.relationshipToHead || 'Member'})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Optional Quick Relational Family Links */}
          {assemblyMembersForLinking.length > 0 && (
            <div className="pt-3 border-t border-blue-200/70 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B1B4F]">
                Quick Family Links (Optional)
              </div>
              <p className="text-[11px] text-slate-600">
                Link this member to existing relatives (spouse, parent, child, grandchild, or guardian). You can also manage these anytime from the Family tab.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <select
                  value={quickLinkMemberId}
                  onChange={(e) => setQuickLinkMemberId(e.target.value)}
                  className="sm:col-span-6 h-10 px-3 border border-slate-200 rounded-xl text-xs bg-white"
                >
                  <option value="">Select existing relative...</option>
                  {assemblyMembersForLinking.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} {m.phone ? `(${m.phone})` : ''}
                    </option>
                  ))}
                </select>
                <select
                  value={quickLinkType}
                  onChange={(e) => setQuickLinkType(e.target.value as MemberRelationshipType)}
                  className="sm:col-span-4 h-10 px-3 border border-slate-200 rounded-xl text-xs bg-white"
                >
                  {RELATIONSHIP_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!quickLinkMemberId) return;
                    if (pendingFamilyLinks.some((x) => x.relatedMemberId === quickLinkMemberId)) {
                      notify('This member is already in your pending family links.', 'info');
                      return;
                    }
                    setPendingFamilyLinks((prev) => [
                      ...prev,
                      { relatedMemberId: quickLinkMemberId, relationshipType: quickLinkType },
                    ]);
                    setQuickLinkMemberId('');
                  }}
                  className="sm:col-span-2 h-10 px-3 rounded-xl bg-[#12307D] hover:bg-[#0B1B4F] text-white text-xs font-semibold cursor-pointer"
                >
                  Add Link
                </button>
              </div>
              {pendingFamilyLinks.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {pendingFamilyLinks.map((pl) => {
                    const target = allMembers.find((m) => m.id === pl.relatedMemberId);
                    return (
                      <span
                        key={pl.relatedMemberId}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-xs text-slate-800"
                      >
                        <strong>{target?.fullName || pl.relatedMemberId}</strong> as {pl.relationshipType}
                        <button
                          type="button"
                          onClick={() =>
                            setPendingFamilyLinks((prev) =>
                              prev.filter((x) => x.relatedMemberId !== pl.relatedMemberId)
                            )
                          }
                          className="text-rose-600 hover:underline font-bold cursor-pointer"
                          aria-label="Remove pending link"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {householdMode === 'new' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Household Name <span className="text-rose-600">*</span>
                </label>
                <input
                  value={newHousehold.name}
                  onChange={(e) => setNewHousehold((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Mensah Family Household"
                  className={`w-full h-11 px-3 border rounded-xl text-sm bg-white ${
                    errors['__householdName'] ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors['__householdName'] && (
                  <p className="text-xs text-rose-600 mt-1">{errors['__householdName']}</p>
                )}
              </div>
              <input
                value={newHousehold.community}
                onChange={(e) => setNewHousehold((p) => ({ ...p, community: e.target.value }))}
                placeholder="Community / Suburb"
                className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm bg-white"
              />
              <input
                value={newHousehold.residentialAddress}
                onChange={(e) => setNewHousehold((p) => ({ ...p, residentialAddress: e.target.value }))}
                placeholder="House No. / Residential Address"
                className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm bg-white"
              />
              <input
                value={newHousehold.digitalAddress}
                onChange={(e) => setNewHousehold((p) => ({ ...p, digitalAddress: e.target.value }))}
                placeholder="Digital Address (optional)"
                className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm bg-white"
              />
              <select
                value={relationshipToHead}
                onChange={(e) => setRelationshipToHead(e.target.value as FamilyRelationshipType)}
                className="w-full h-11 px-3 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {RELATIONSHIPS.map((rel) => (
                  <option key={rel} value={rel}>Member role: {rel}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Dynamic Configured Sections */}
        {sortedSections.map((sec) => {
          const visibleFields = [...sec.fields]
            .filter((f) => isFieldVisible(f, values))
            .sort((a, b) => a.order - b.order);
          if (visibleFields.length === 0) return null;

          return (
            <section key={sec.id} className="space-y-4">
              <div className="border-b-2 border-[#0B1B4F]/10 pb-2">
                <h3 className="text-sm sm:text-base font-bold text-[#0B1B4F]">{sec.title}</h3>
                {sec.subtitle && <p className="text-xs text-slate-500 mt-0.5">{sec.subtitle}</p>}
                {sec.instructions && (
                  <p className="text-[11px] italic text-slate-500 mt-1">{sec.instructions}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visibleFields.map((field) => (
                  <div
                    key={field.id}
                    className={
                      field.width === 'full' || field.type === 'long_text' || field.type === 'gps'
                        ? 'sm:col-span-2'
                        : ''
                    }
                  >
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {field.label}
                      {field.required && <span className="text-rose-600 ml-0.5">*</span>}
                    </label>
                    {renderFieldInput(field)}
                    {field.helpText && field.type !== 'checkbox' && (
                      <p className="text-[11px] text-slate-400 mt-1">{field.helpText}</p>
                    )}
                    {errors[field.key] && field.type !== 'gps' && (
                      <p className="text-xs text-rose-600 mt-1 font-medium">{errors[field.key]}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        {/* Sticky-friendly Mobile Footer Actions */}
        <div className="pt-4 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="h-11 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSaveDraft()}
              className="h-11 px-4 rounded-xl border border-[#12307D]/30 text-[#12307D] hover:bg-blue-50 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Draft
            </button>
          </div>
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-[#0B1B4F] hover:bg-[#12307D] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4 text-[#F8C300]" />
            Review &amp; Submit
          </button>
        </div>
      </div>
    </form>
  );
};
