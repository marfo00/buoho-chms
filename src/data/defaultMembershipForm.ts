import { Member, MembershipFieldCondition, MembershipFormConfig, MembershipFormField } from '../types/chms';

export const DEFAULT_EDUCATION_OPTIONS: string[] = [
  'No formal education',
  'Primary',
  'Junior High School',
  'Senior High School',
  'Technical/Vocational',
  'Diploma',
  "Bachelor's Degree",
  'Postgraduate',
  'Other',
];

export const DEFAULT_MARITAL_OPTIONS: string[] = [
  'Single',
  'Married',
  'Divorced',
  'Widowed',
  'Separated',
];

export const CORE_MEMBER_FIELD_KEYS = new Set<string>([
  'gender',
  'firstName',
  'middleName',
  'lastName',
  'dateOfBirth',
  'placeOfBirth',
  'hometown',
  'memberType',
  'maritalStatus',
  'occupation',
  'educationLevel',
  'educationOther',
  'phone',
  'alternatePhone',
  'email',
  'gps',
  'gpsAddress',
  'addressLine1',
  'streetName',
  'cityTown',
  'community',
  'digitalAddress',
  'dateConverted',
  'dateJoined',
  'previousChurch',
  'holyGhostBaptized',
  'holySpiritBaptismDate',
  'waterBaptized',
  'dateBaptized',
  'waterBaptismPlace',
  'waterBaptismDistrictOrChurch',
  'waterBaptismMinister',
  'dedicated',
  'dedicationDate',
  'dedicationMinister',
  'dedicationChurch',
  'communicant',
  'emergencyContactName',
  'emergencyContactPhone',
  'pastoralNotes',
]);

export function createDefaultMembershipFormConfig(): MembershipFormConfig {
  const now = new Date().toISOString();
  return {
    id: 'default-membership-form',
    organizationTitle: 'THE CHURCH OF PENTECOST',
    formTitle: 'CHURCH MEMBERSHIP REGISTRATION FORM',
    introText:
      'Fields marked with an asterisk (*) are required. Complete the applicable fields. Dates should be entered in DD/MM/YYYY format.',
    version: 1,
    status: 'published',
    publishedAt: now,
    publishedBy: 'System Default',
    updatedAt: now,
    updatedBy: 'System Default',
    sections: [
      {
        id: 'sec-personal',
        key: 'personal',
        title: 'Section One — Personal Information',
        subtitle: 'Identity, background, marital status, occupation, and education',
        order: 1,
        hidden: false,
        fields: [
          {
            id: 'f-gender',
            key: 'gender',
            isCore: true,
            label: 'Gender',
            type: 'multiple_choice',
            required: false,
            enabled: true,
            hidden: false,
            order: 1,
            options: ['Male', 'Female'],
            width: 'half',
          },
          {
            id: 'f-member-type',
            key: 'memberType',
            isCore: true,
            label: 'Member Type',
            type: 'multiple_choice',
            required: true,
            enabled: true,
            hidden: false,
            order: 2,
            options: ['Member', 'New Convert'],
            width: 'half',
          },
          {
            id: 'f-first-name',
            key: 'firstName',
            isCore: true,
            label: 'First Name',
            type: 'short_text',
            required: true,
            enabled: true,
            hidden: false,
            order: 3,
            placeholder: 'e.g. Kwame',
            width: 'half',
          },
          {
            id: 'f-middle-name',
            key: 'middleName',
            isCore: true,
            label: 'Middle Name',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 4,
            placeholder: 'Optional',
            width: 'half',
          },
          {
            id: 'f-last-name',
            key: 'lastName',
            isCore: true,
            label: 'Last Name',
            type: 'short_text',
            required: true,
            enabled: true,
            hidden: false,
            order: 5,
            placeholder: 'e.g. Mensah',
            width: 'half',
          },
          {
            id: 'f-dob',
            key: 'dateOfBirth',
            isCore: true,
            label: 'Date of Birth',
            type: 'date',
            required: false,
            enabled: true,
            hidden: false,
            order: 6,
            helpText: 'DD/MM/YYYY format',
            width: 'half',
          },
          {
            id: 'f-pob',
            key: 'placeOfBirth',
            isCore: true,
            label: 'Place of Birth',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 7,
            placeholder: 'Town / City of birth',
            width: 'half',
          },
          {
            id: 'f-hometown',
            key: 'hometown',
            isCore: true,
            label: 'Hometown',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 8,
            placeholder: 'e.g. Buoho',
            width: 'half',
          },
          {
            id: 'f-marital',
            key: 'maritalStatus',
            isCore: true,
            label: 'Marital Status',
            type: 'dropdown',
            required: false,
            enabled: true,
            hidden: false,
            order: 9,
            options: [...DEFAULT_MARITAL_OPTIONS],
            width: 'half',
          },
          {
            id: 'f-occupation',
            key: 'occupation',
            isCore: true,
            label: 'Occupation',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 10,
            placeholder: 'Current occupation or trade',
            width: 'half',
          },
          {
            id: 'f-education',
            key: 'educationLevel',
            isCore: true,
            label: 'Level of Education',
            type: 'dropdown',
            required: false,
            enabled: true,
            hidden: false,
            order: 11,
            options: [...DEFAULT_EDUCATION_OPTIONS],
            allowOther: true,
            otherFieldKey: 'educationOther',
            otherLabel: 'Specify Qualification',
            width: 'full',
          },
        ],
      },
      {
        id: 'sec-contact',
        key: 'contact',
        title: 'Section Two — Contact and Residential Information',
        subtitle: 'Phone, email, household link, GPS, and residential address details',
        instructions:
          'When registering a member through an existing household, address and GPS details are automatically linked to avoid duplicate entry.',
        order: 2,
        hidden: false,
        fields: [
          {
            id: 'f-phone',
            key: 'phone',
            isCore: true,
            label: 'Phone Number',
            type: 'phone',
            required: false,
            enabled: true,
            hidden: false,
            order: 1,
            placeholder: 'e.g. 024 000 0000',
            width: 'half',
          },
          {
            id: 'f-email',
            key: 'email',
            isCore: true,
            label: 'Email Address',
            type: 'email',
            required: false,
            enabled: true,
            hidden: false,
            order: 2,
            placeholder: 'Optional email address',
            width: 'half',
          },
          {
            id: 'f-gps-coords',
            key: 'gps',
            isCore: true,
            label: 'GPS Location Capture',
            type: 'gps',
            required: false,
            enabled: true,
            hidden: false,
            order: 3,
            helpText: 'Use device location permission or link to household GPS.',
            width: 'full',
          },
          {
            id: 'f-gps-address',
            key: 'gpsAddress',
            isCore: true,
            label: 'GPS Address',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 4,
            placeholder: 'e.g. AK-123-4567 or coordinates description',
            width: 'half',
          },
          {
            id: 'f-digital-address',
            key: 'digitalAddress',
            isCore: true,
            label: 'Digital Address',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 5,
            placeholder: 'Where applicable (e.g. GhanaPost GPS)',
            width: 'half',
          },
          {
            id: 'f-address-line-1',
            key: 'addressLine1',
            isCore: true,
            label: 'Address Line 1',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 6,
            placeholder: 'House number / Landmark',
            width: 'half',
          },
          {
            id: 'f-street-name',
            key: 'streetName',
            isCore: true,
            label: 'Street Name',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 7,
            placeholder: 'Street or lane name',
            width: 'half',
          },
          {
            id: 'f-city-town',
            key: 'cityTown',
            isCore: true,
            label: 'City / Town',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 8,
            placeholder: 'e.g. Buoho / Kumasi',
            width: 'half',
          },
          {
            id: 'f-community',
            key: 'community',
            isCore: true,
            label: 'Community',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 9,
            placeholder: 'Area / suburb / community',
            width: 'half',
          },
        ],
      },
      {
        id: 'sec-membership',
        key: 'membership',
        title: 'Section Three — Church Membership and Conversion',
        subtitle: 'Conversion date and church joining date are recorded separately',
        order: 3,
        hidden: false,
        fields: [
          {
            id: 'f-date-converted',
            key: 'dateConverted',
            isCore: true,
            label: 'Date of Conversion',
            type: 'date',
            required: false,
            enabled: true,
            hidden: false,
            order: 1,
            helpText: 'DD/MM/YYYY — Leave blank if unknown.',
            width: 'half',
          },
          {
            id: 'f-date-joined',
            key: 'dateJoined',
            isCore: true,
            label: 'Date Joined the Church',
            type: 'date',
            required: false,
            enabled: true,
            hidden: false,
            order: 2,
            helpText: 'DD/MM/YYYY — Recorded independently from conversion date.',
            width: 'half',
          },
        ],
      },
      {
        id: 'sec-baptism',
        key: 'baptism',
        title: 'Section Four — Baptism Information',
        subtitle: 'Holy Spirit Baptism and Water Baptism records',
        instructions: 'Leave historical dates or minister details blank if unknown.',
        order: 4,
        hidden: false,
        fields: [
          {
            id: 'f-hs-baptized',
            key: 'holyGhostBaptized',
            isCore: true,
            label: 'Holy Spirit Baptism',
            type: 'yes_no',
            required: false,
            enabled: true,
            hidden: false,
            order: 1,
            width: 'half',
          },
          {
            id: 'f-hs-baptized-date',
            key: 'holySpiritBaptismDate',
            isCore: true,
            label: 'Date of Holy Spirit Baptism',
            type: 'date',
            required: false,
            enabled: true,
            hidden: false,
            order: 2,
            helpText: 'DD/MM/YYYY',
            dependsOn: { fieldKey: 'holyGhostBaptized', operator: 'equals', value: 'Yes' },
            width: 'half',
          },
          {
            id: 'f-water-baptized',
            key: 'waterBaptized',
            isCore: true,
            label: 'Water Baptism',
            type: 'yes_no',
            required: false,
            enabled: true,
            hidden: false,
            order: 3,
            width: 'half',
          },
          {
            id: 'f-water-baptized-date',
            key: 'dateBaptized',
            isCore: true,
            label: 'Date of Water Baptism',
            type: 'date',
            required: false,
            enabled: true,
            hidden: false,
            order: 4,
            helpText: 'DD/MM/YYYY',
            dependsOn: { fieldKey: 'waterBaptized', operator: 'equals', value: 'Yes' },
            width: 'half',
          },
          {
            id: 'f-water-baptized-place',
            key: 'waterBaptismPlace',
            isCore: true,
            label: 'Place of Water Baptism',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 5,
            dependsOn: { fieldKey: 'waterBaptized', operator: 'equals', value: 'Yes' },
            width: 'half',
          },
          {
            id: 'f-water-baptized-district',
            key: 'waterBaptismDistrictOrChurch',
            isCore: true,
            label: "Baptism Minister's District or Church",
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 6,
            dependsOn: { fieldKey: 'waterBaptized', operator: 'equals', value: 'Yes' },
            width: 'half',
          },
          {
            id: 'f-water-baptized-minister',
            key: 'waterBaptismMinister',
            isCore: true,
            label: 'Minister Who Officiated the Baptism',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 7,
            dependsOn: { fieldKey: 'waterBaptized', operator: 'equals', value: 'Yes' },
            width: 'full',
          },
        ],
      },
      {
        id: 'sec-dedication',
        key: 'dedication',
        title: 'Section Five — Dedication Information',
        subtitle: 'Child / member dedication record where applicable',
        order: 5,
        hidden: false,
        fields: [
          {
            id: 'f-dedicated',
            key: 'dedicated',
            isCore: true,
            label: 'Dedicated',
            type: 'yes_no',
            required: false,
            enabled: true,
            hidden: false,
            order: 1,
            width: 'half',
          },
          {
            id: 'f-dedication-date',
            key: 'dedicationDate',
            isCore: true,
            label: 'Dedication Date',
            type: 'date',
            required: false,
            enabled: true,
            hidden: false,
            order: 2,
            helpText: 'DD/MM/YYYY',
            dependsOn: { fieldKey: 'dedicated', operator: 'equals', value: 'Yes' },
            width: 'half',
          },
          {
            id: 'f-dedication-minister',
            key: 'dedicationMinister',
            isCore: true,
            label: 'Minister Who Officiated the Dedication',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 3,
            dependsOn: { fieldKey: 'dedicated', operator: 'equals', value: 'Yes' },
            width: 'half',
          },
          {
            id: 'f-dedication-church',
            key: 'dedicationChurch',
            isCore: true,
            label: 'Church Where Dedication Took Place',
            type: 'short_text',
            required: false,
            enabled: true,
            hidden: false,
            order: 4,
            dependsOn: { fieldKey: 'dedicated', operator: 'equals', value: 'Yes' },
            width: 'half',
          },
        ],
      },
      {
        id: 'sec-communion',
        key: 'communion',
        title: 'Section Six — Communion',
        subtitle: 'Used for membership reporting, statistics, and filtering',
        order: 6,
        hidden: false,
        fields: [
          {
            id: 'f-communicant',
            key: 'communicant',
            isCore: true,
            label: 'Communicant',
            type: 'yes_no',
            required: false,
            enabled: true,
            hidden: false,
            order: 1,
            helpText: 'Select Yes if the member partakes in the Lord’s Supper (Communion).',
            width: 'half',
          },
        ],
      },
    ],
  };
}

export function isConditionMet(
  condition: MembershipFieldCondition | undefined,
  values: Record<string, unknown>
): boolean {
  if (!condition || !condition.fieldKey) return true;
  const raw = values[condition.fieldKey];
  const normalized =
    raw === true ? 'Yes' : raw === false ? 'No' : raw == null ? '' : String(raw).trim();
  const target = condition.value.trim();
  if (condition.operator === 'equals') {
    return normalized.toLowerCase() === target.toLowerCase();
  }
  return normalized.toLowerCase() !== target.toLowerCase();
}

export function isFieldVisible(
  field: MembershipFormField,
  values: Record<string, unknown>
): boolean {
  if (!field.enabled || field.hidden) return false;
  return isConditionMet(field.dependsOn, values);
}

/**
 * Checks for likely duplicate member records within the same assembly.
 */
export function findDuplicateMembers(
  candidates: Member[],
  input: {
    excludeId?: string;
    localAssemblyId: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    phone?: string;
    dateOfBirthIso?: string;
  }
): { member: Member; reasons: string[] }[] {
  const norm = (s?: string) => (s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const digits = (s?: string) => (s || '').replace(/\D/g, '');

  const fullName = norm([input.firstName, input.middleName, input.lastName].filter(Boolean).join(' '));
  const firstLast = norm(`${input.firstName} ${input.lastName}`);
  const inPhone = digits(input.phone);

  const matches: { member: Member; reasons: string[] }[] = [];

  for (const m of candidates) {
    if (input.excludeId && m.id === input.excludeId) continue;
    if (m.localAssemblyId !== input.localAssemblyId) continue;

    const reasons: string[] = [];
    const mName = norm(m.fullName);
    const mFirstLast =
      m.firstName && m.lastName ? norm(`${m.firstName} ${m.lastName}`) : mName;
    const mPhone = digits(m.phone);

    if (fullName && (mName === fullName || (firstLast && mFirstLast === firstLast))) {
      reasons.push('Matching full name in the same assembly');
    }
    if (inPhone && inPhone.length >= 9 && mPhone && mPhone === inPhone) {
      reasons.push('Matching phone number');
    }
    if (
      input.dateOfBirthIso &&
      m.dateOfBirth &&
      m.dateOfBirth === input.dateOfBirthIso &&
      firstLast &&
      (mName.includes(norm(input.lastName)) || mName.includes(norm(input.firstName)))
    ) {
      reasons.push('Matching date of birth and name');
    }

    if (reasons.length > 0) {
      matches.push({ member: m, reasons });
    }
  }

  return matches;
}

/**
 * Generates human-readable field diffs for Member Change History.
 */
export function computeMemberChanges(before: Member, after: Member): { field: string; label: string; before: string; after: string }[] {
  const tracked: { key: keyof Member; label: string }[] = [
    { key: 'fullName', label: 'Full Name' },
    { key: 'gender', label: 'Gender' },
    { key: 'dateOfBirth', label: 'Date of Birth' },
    { key: 'placeOfBirth', label: 'Place of Birth' },
    { key: 'hometown', label: 'Hometown' },
    { key: 'memberType', label: 'Member Type' },
    { key: 'membershipStatus', label: 'Membership Status' },
    { key: 'maritalStatus', label: 'Marital Status' },
    { key: 'occupation', label: 'Occupation' },
    { key: 'educationLevel', label: 'Level of Education' },
    { key: 'educationOther', label: 'Education (Other)' },
    { key: 'phone', label: 'Phone' },
    { key: 'email', label: 'Email' },
    { key: 'addressLine1', label: 'Address Line 1' },
    { key: 'streetName', label: 'Street Name' },
    { key: 'cityTown', label: 'City / Town' },
    { key: 'community', label: 'Community' },
    { key: 'digitalAddress', label: 'Digital Address' },
    { key: 'gpsAddress', label: 'GPS Address' },
    { key: 'householdId', label: 'Linked Household' },
    { key: 'relationshipToHead', label: 'Relationship to Head' },
    { key: 'dateConverted', label: 'Date of Conversion' },
    { key: 'dateJoined', label: 'Date Joined Church' },
    { key: 'holyGhostBaptized', label: 'Holy Spirit Baptism' },
    { key: 'holySpiritBaptismDate', label: 'Holy Spirit Baptism Date' },
    { key: 'waterBaptized', label: 'Water Baptism' },
    { key: 'dateBaptized', label: 'Water Baptism Date' },
    { key: 'waterBaptismPlace', label: 'Water Baptism Place' },
    { key: 'waterBaptismDistrictOrChurch', label: 'Baptism District/Church' },
    { key: 'waterBaptismMinister', label: 'Baptism Minister' },
    { key: 'dedicated', label: 'Dedicated' },
    { key: 'dedicationDate', label: 'Dedication Date' },
    { key: 'dedicationMinister', label: 'Dedication Minister' },
    { key: 'dedicationChurch', label: 'Dedication Church' },
    { key: 'communicant', label: 'Communicant' },
  ];

  const fmt = (v: unknown) => {
    if (v === true) return 'Yes';
    if (v === false) return 'No';
    if (v == null || v === '') return '—';
    return String(v);
  };

  const changes: { field: string; label: string; before: string; after: string }[] = [];

  for (const t of tracked) {
    const b = fmt(before[t.key]);
    const a = fmt(after[t.key]);
    if (b !== a) {
      changes.push({ field: String(t.key), label: t.label, before: b, after: a });
    }
  }

  // Track custom field changes
  const bCustom = before.customFields || {};
  const aCustom = after.customFields || {};
  const customKeys = new Set([...Object.keys(bCustom), ...Object.keys(aCustom)]);
  for (const k of customKeys) {
    const b = fmt(bCustom[k]);
    const a = fmt(aCustom[k]);
    if (b !== a) {
      changes.push({ field: `customFields.${k}`, label: k.replace(/_/g, ' '), before: b, after: a });
    }
  }

  return changes;
}
