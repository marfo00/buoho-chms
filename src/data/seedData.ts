import {
  AppSettings,
  AttendanceRecord,
  AuditLog,
  ChurchOfficer,
  District,
  FinanceCategory,
  LocalAssembly,
  Member,
  Ministry,
  ReportReturn,
  ReportTemplate,
  WelfareEvent,
} from '../types/chms';
import { ROLE_PERMISSIONS } from '../lib/permissions';

export { ROLE_PERMISSIONS };

export const INITIAL_SETTINGS: AppSettings = {
  organizationName: 'The Church of Pentecost',
  areaName: 'Suame Area',
  districtName: 'Buoho District',
  districtCode: 'BUO-DIST',
  country: 'Ghana',
  region: 'Ashanti Region',
  headquartersAssembly: 'Buoho Central Assembly',
  pastorName: 'Ps. Thomas Appiah',
  clerkName: '',
  contactPhone: '',
  contactEmail: '',
  currencyCode: 'GHS',
  currencySymbol: 'GH₵',
  timezone: 'Africa/Accra',
  dateFormat: 'YYYY-MM-DD',
  logoLabel: 'BUOHO DISTRICT',
  logoUrl: '/assets/aistudio/buoho_central_logo_3768320d.jpg',
};

export const INITIAL_DISTRICT: District = {
  id: 'dist-buoho',
  name: 'Buoho District',
  code: 'BUO-DIST',
  areaName: 'Suame Area',
  nationalHqName: 'The Church of Pentecost',
  country: 'Ghana',
  region: 'Ashanti Region',
  pastorName: 'Ps. Thomas Appiah',
  clerkName: '',
  headquartersAssembly: 'Buoho Central Assembly',
  phone: '',
  currencyCode: 'GHS',
  currencySymbol: 'GH₵',
  timezone: 'Africa/Accra',
  dateFormat: 'YYYY-MM-DD',
  logoUrl: '/assets/aistudio/buoho_central_logo_3768320d.jpg',
};

/**
 * Raw imported officer list from scripts/generateOfficersData.cjs.
 * Format: "Name [Role, AssemblyKey, Phone]"
 * Fabricated emails, Unsplash stock photos, and formulaic ordination dates
 * from the legacy generator have been intentionally stripped.
 */
const RAW_IMPORTED_OFFICERS: string[] = [
  "Adunkwaa Stephen [Elder, Sasa, 0242808344]",
  "Agyapong Ataa Rejoice [Deaconess, Victory, 0248975930]",
  "Agyei Yeboah [Deacon, Wioso, 0554791236]",
  "Agyemang Emmanuel [Deacon, Revival, 0553844114]",
  "Amoah Frank [Deacon, Wioso, 0243351377]",
  "Amoah Gabriel [Deacon, Wioso, 0596353566]",
  "Amonima Janet [Deaconess, Bomso, 0553826669]",
  "Ampofo Comfort [Deaconess, Ampabame, 0545306367]",
  "Ansah Sampson [Elder, Ampabame, 0559035309]",
  "Appiah Dickson [Deacon, Ampabame, 0242579383]",
  "Baffour Gyau [Deacon, Wioso, 0547724915]",
  "Beatrice Adjartey [Deaconess, Sasa, 0553408492]",
  "Bernice Amankwah [Deaconess, Sasa, 0244948255]",
  "Boakye Paul [Deacon, Sasa, 0531665206]",
  "Bosiako Eric [Elder, Atrama, 0248761499]",
  "Bright Yeboah [Deacon, Wioso, 0552530883]",
  "Candy Afia Kyerewaah [Deaconess, Revival, 0246650990]",
  "Christopher Sarfo [Elder, Akrowa, 0242864483]",
  "Comfort Acheampong [Deaconess, Victory, 0552207740]",
  "Comfort Adu [Deaconess, Revival, 0242906209]",
  "Comfort AKOTO [Deaconess, Victory, 0544685758]",
  "Comfort Boahemaa [Deaconess, Victory, 0246191410]",
  "Constance Ampoma [Deaconess, Central, 0240395009]",
  "Constance F. Worae [Deaconess, Central, 0244328436]",
  "Daniel A. Nyantakyi [Elder, English, 0545573114]",
  "Daniel Antwi [Deacon, Victory, 0596249660]",
  "Daniel Benard Kumoro [Elder, Akrowa, 0241758622]",
  "Deborah Kwarteng [Deaconess, Sasa, 0243377825]",
  "Deborah Opoku [Deaconess, Atrama, 0249709570]",
  "Deetey Malachi [Deacon, Sasa, 0596101624]",
  "Dickson Opoku [Elder, Victory, 0248925723]",
  "Dorcas Ofori [Deaconess, Sasa, 0550720079]",
  "Elizabeth Amankwah [Deaconess, Ampabame, 0559780196]",
  "Ellen Ansah [Deaconess, Ampabame, 0559305601]",
  "Emmanuel A. Mensah [Elder, Wioso, 0246457428]",
  "Emmanuel Acheampong [Elder, Revival, 0240349556]",
  "Emmanuel Atta [Elder, Bomso, 0553824635]",
  "Emmanuella O. Owusu [Deaconess, Revival, 0243334708]",
  "Enock Addo [Elder, Ampabame, 0244054127]",
  "Eric Berko [Elder, Wioso, 0207010676]",
  "Ernestina Nketia [Deaconess, Central, 0208520810]",
  "Esther Abo\u0430gyewaa [Deaconess, Miracle, 0532437459]",
  "Evans Kusi Worae [Elder, Central, 0244602826]",
  "Faustina Arthur [Deaconess, Central, 0249799064]",
  "FELICIA D. ESHON [Deaconess, Victory, 0245320236]",
  "Felicia Mireku [Deaconess, Victory, 0555677133]",
  "Felicia Owusu Ansah [Deaconess, Atrama, 0550479975]",
  "Florence Appiah [Deaconess, Victory, 0550736196]",
  "Francis Kwarteng [Elder, Bomso, 0249752598]",
  "Frimpong Gideon [Deacon, Akrowa, 0256744443]",
  "Georgina Bio [Deaconess, Wioso, 0246038474]",
  "Gideon Kofi Appia [Deacon, Revival, 0246641609]",
  "Gideon Kyei [Elder, English, 0248446855]",
  "Gladys Ofori [Deaconess, Sasa, 0552927586]",
  "Gladys Osei Gyamfi [Deaconess, Revival, 0549722052]",
  "Gladys Yeboah [Deaconess, Miracle, 0540681090]",
  "Gloria Mantey [Deaconess, Victory, 0241377932]",
  "Godfred G. Frimpong [Deacon, Wioso, 0593113269]",
  "Gyau Emelia [Deaconess, Sasa, 0554023464]",
  "Gyau Prince [Deacon, Akrowa, 0599657335]",
  "Gyinaye Kwaku [Deacon, Victory, 0552802246]",
  "Helena S. Donkor [Deaconess, Miracle, 0540898040]",
  "Isaac Nyantakyi Antwi [Elder, Revival, 0242622576]",
  "Isacc Bio [Elder, Wioso, 024264392]",
  "Jackelyn Nyarko [Deaconess, Wioso, 0557737954]",
  "James Boateng [Elder, Revival, 0558847969]",
  "Janet Acheampong [Deaconess, Central, 0244172189]",
  "Joel Osei Tutu [Elder, Sasa, 0244859834]",
  "Joseph Acheampong [Elder, Wioso, 0240088658]",
  "Joseph Ankomah [Deacon, English, 024496345]",
  "Joyce Sakyi [Deaconess, Bethel, 0545856883]",
  "Joycelyn Yeboah [Deaconess, Sasa, 0553324481]",
  "Kenneth Antwi [Deacon, Central, 0247146230]",
  "Kusi Gideon [Deacon, Sasa, 0597643685]",
  "Kyei Baffour [Deacon, Sasa, 0541697770]",
  "Kyei Kate [Deaconess, Central, 0242648830]",
  "Kyei Lawrencia [Deaconess, English, 0243023066]",
  "Leticia Yeboah [Deaconess, Wioso, 0243801385]",
  "Listowel Nimoh [Elder, Bethel, 0543155955]",
  "Lucy Aiden [Deaconess, Central, 0247766617]",
  "Martha Nimoh [Deaconess, Bethel, 0599517474]",
  "Martha O. Dwamina [Deaconess, Wioso, 0244829941]",
  "Mary Amoako Appiah [Deaconess, Revival, 0553621369]",
  "Mary Kwarteng [Deaconess, Wioso, 0243934583]",
  "Mercy Mintah [Deaconess, Sasa, 0541678967]",
  "Micheal Gyasi [Deacon, Victory, 0554565960]",
  "Micheal Opoku [Deacon, Wioso, 0542604093]",
  "Mireku Lawson [Elder, Victory, 0245978849]",
  "Naomi Nyarko [Deaconess, Revival, 0248937367]",
  "Naomi Sarpong [Deaconess, Revival, 0257098844]",
  "Nsowaa Owusu [Deaconess, Revival, 0547360504]",
  "Nyamekye Bright [Elder, Sasa, 0245209042]",
  "Olivia Wazemba [Deaconess, Bethel, 0244835757]",
  "Opoku Agyemang [Elder, Bomso, 0247007741]",
  "Osei Kwame [Deacon, Victory, 0242974678]",
  "Osei Owusu Manu [Elder, Revival, 0503106146]",
  "Owusu Ansah Joseph [Deacon, Maranatha, 0559680197]",
  "Owusu Rebecca [Deaconess, Bomso, 0546030556]",
  "Owusu Richard [Elder, Bomso, 0242043253]",
  "Owusu Tabri Paul [Elder, Revival, 0537505340]",
  "Patience Adomako [Deaconess, Bethel, 0245416295]",
  "Patrick Opoku [Elder, Ampabame, 0597823880]",
  "Paul Amoah [Deacon, Revival, 0248468026]",
  "Paul Nti [Elder, Sasa, 0242365473]",
  "Phaliomina Serwaa [Deaconess, Ampabame, 0244812856]",
  "PHILIP NTI [Deaconess, Revival, 0208186346]",
  "Prince Owusu [Deaconess, Ampabame, 0246465739]",
  "Priscilla Kyei [Deaconess, English, 0243222843]",
  "Priscilla S. Donkor [Deaconess, Miracle, 0547539903]",
  "Rebecca Amoah [Deaconess, Wioso, 0640246220]",
  "Rebecca Appiah [Deaconess, Revival, 0544228938]",
  "Rebecca Ofori [Deaconess, Akrowa, 0246246480]",
  "Regina Boateng [Deaconess, Sasa, 0546969584]",
  "Richard Mensah [Deaconess, Atrama, 0244449916]",
  "Richmond Adufour [Elder, Revival, 0246465963]",
  "Richmond Opoku [Deacon, Miracle, 0832833514]",
  "Rose Kumoro [Deaconess, Revival, 054468712]",
  "Rose Ofori Acheampong [Deaconess, Victory, 0249319736]",
  "Ruth Amedume [Deaconess, Sasa, 0248120814]",
  "Samuel Arthur [Deacon, Central, 0557311677]",
  "Samuel Ghansah [Elder, Wioso, 0249281783]",
  "Samuel Yaw Bodi [Elder, Miracle, 0543511222]",
  "Sharlot Kwadu [Deaconess, Atrama, 0243963383]",
  "Stephen Sarfo [Elder, English, 0556728379]",
  "Sussan Mildred Addo [Deaconess, English, 0245912851]",
  "Theresah Amoah [Deaconess, Wioso, 0243754517]",
  "Victoria Akyaa Adomako [Deaconess, English, 0243344485]",
  "Victoria Fosuah Mensah [Deaconess, Revival, 0544691325]",
  "Vida Acheampong [Deaconess, Wioso, 0544623938]",
  "Vida Obeng Danso [Deaconess, Akrowa, 0551428677]",
  "Vincent A. Owusu [Deaconess, Central, 024475211]",
  "WILLIAMS Kwarteng [Elder, Wioso, 0244531011]",
  "Yeboah Prince [Elder, Wioso, 0240081141]",
];

const ASSEMBLY_LOOKUP: Record<string, { id: string; name: string }> = {
  Central: { id: 'loc-buoho-central', name: 'Buoho Central Assembly' },
  Sasa: { id: 'loc-sasa', name: 'Sasa Assembly' },
  Revival: { id: 'loc-revival', name: 'Revival Assembly' },
  Victory: { id: 'loc-victory', name: 'Victory Assembly' },
  English: { id: 'loc-english', name: 'English Assembly' },
  Miracle: { id: 'loc-miracle', name: 'Miracle Assembly' },
  Bethel: { id: 'loc-bethel', name: 'Bethel Assembly' },
  Wioso: { id: 'loc-wioso', name: 'Wioso Assembly' },
  Atrama: { id: 'loc-atrama', name: 'Atrama Assembly' },
  Ampabame: { id: 'loc-ampabame', name: 'Ampabame Assembly' },
  Bomso: { id: 'loc-bomso', name: 'Bomso Assembly' },
  Maranatha: { id: 'loc-maranatha', name: 'Maranatha Assembly' },
  Akrowa: { id: 'loc-akrowa', name: 'Akrowa Assembly' },
};

const VALID_GH_PREFIXES = new Set([
  '20', '23', '24', '25', '26', '27', '28',
  '50', '53', '54', '55', '56', '57', '59',
]);

const SUSPECT_DEACONESS_NAMES = [
  'PHILIP NTI',
  'Prince Owusu',
  'Richard Mensah',
  'Vincent A. Owusu',
];

function validateGhPhone(rawPhone: string): { formatted: string; issue?: string } {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    const prefix = digits.slice(1, 3);
    const formatted = `+233 ${digits.slice(1, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
    if (!VALID_GH_PREFIXES.has(prefix)) {
      return { formatted, issue: `Unrecognized Ghana mobile prefix (0${prefix}) — please verify.` };
    }
    return { formatted };
  }
  return {
    formatted: digits.startsWith('0') ? `+233 ${digits.slice(1)}` : rawPhone,
    issue: `Malformed or incomplete phone number (${rawPhone}) — expected 10 local digits.`,
  };
}

function buildImportedOfficers(): ChurchOfficer[] {
  const list: ChurchOfficer[] = [
    {
      id: 'off-001',
      fullName: 'Ps. Thomas Appiah',
      gender: 'Male',
      phone: '',
      email: '',
      officerRole: 'Pastor',
      districtId: 'dist-buoho',
      districtName: 'Buoho District',
      localAssemblyId: 'loc-buoho-central',
      localAssemblyName: 'Buoho Central Assembly',
      status: 'Active',
      notes: 'District Minister record from repository seed. Contact details removed pending verification.',
      verificationStatus: 'Pending Verification',
      verificationIssues: ['Phone number and email require official confirmation.'],
      dataOrigin: 'imported',
    },
    {
      id: 'off-002',
      fullName: 'Mrs. Eva Appiah',
      gender: 'Female',
      phone: '',
      email: '',
      officerRole: "Pastor's Wife",
      districtId: 'dist-buoho',
      districtName: 'Buoho District',
      localAssemblyId: 'loc-buoho-central',
      localAssemblyName: 'Buoho Central Assembly',
      status: 'Active',
      notes: "Pastor's Wife record from repository seed. Contact details removed pending verification.",
      verificationStatus: 'Pending Verification',
      verificationIssues: ['Phone number and email require official confirmation.'],
      dataOrigin: 'imported',
    },
  ];

  RAW_IMPORTED_OFFICERS.forEach((entry, idx) => {
    const match = entry.match(/^(.*?)\s*\[(.*?),\s*(.*?),\s*(.*?)\]$/);
    if (!match) return;
    let rawName = match[1].trim();
    const role = match[2].trim() as ChurchOfficer['officerRole'];
    const localKey = match[3].trim();
    const rawPhone = match[4].trim();

    const issues: string[] = [];
    const notesParts: string[] = [];

    // Detect and normalize Cyrillic homoglyph 'а' (U+0430)
    if (rawName.includes('\u0430')) {
      rawName = rawName.replace(/\u0430/g, 'a');
      notesParts.push('Corrected Cyrillic homoglyph "а" (U+0430) to Latin "a" during import hygiene.');
      issues.push('Name normalized (Cyrillic character corrected) — confirm spelling.');
    }

    // Check uppercase anomalies without guessing surname spelling
    if (/[A-Z]{4,}/.test(rawName)) {
      issues.push('Name contains all-caps segment — review formatting.');
    }

    // Suspect male-named Deaconess entries (do not auto-change role/gender)
    if (role === 'Deaconess' && SUSPECT_DEACONESS_NAMES.some((n) => rawName.toLowerCase() === n.toLowerCase())) {
      issues.push('Listed as Deaconess in source data — verify officer role & gender before confirming.');
    }

    const phoneResult = validateGhPhone(rawPhone);
    if (phoneResult.issue) {
      issues.push(phoneResult.issue);
    }

    const assembly = ASSEMBLY_LOOKUP[localKey] || ASSEMBLY_LOOKUP.Central;
    const isFemale = role === 'Deaconess';
    const prefix = role === 'Elder' ? 'Eld. ' : role === 'Deacon' ? 'Dcn. ' : role === 'Deaconess' ? 'Dns. ' : '';

    list.push({
      id: `off-${String(idx + 3).padStart(3, '0')}`,
      fullName: `${prefix}${rawName}`,
      gender: isFemale ? 'Female' : 'Male',
      phone: phoneResult.formatted,
      officerRole: role,
      districtId: 'dist-buoho',
      districtName: 'Buoho District',
      localAssemblyId: assembly.id,
      localAssemblyName: assembly.name,
      status: 'Active',
      notes: notesParts.length > 0 ? notesParts.join(' ') : undefined,
      verificationStatus: issues.length > 0 ? 'Pending Verification' : 'Imported',
      verificationIssues: issues.length > 0 ? issues : undefined,
      dataOrigin: 'imported',
    });
  });

  return list;
}

export const INITIAL_OFFICERS: ChurchOfficer[] = buildImportedOfficers();

const countOfficers = (assemblyId: string) =>
  INITIAL_OFFICERS.filter((o) => o.localAssemblyId === assemblyId).length;

/**
 * The 13 Buoho District assemblies present in the imported officer dataset.
 * Unverified estimates (totalMembersCount, fabricated secretary names) are omitted
 * so dashboards reflect genuine recorded members rather than inflated placeholders.
 */
export const INITIAL_ASSEMBLIES: LocalAssembly[] = [
  {
    id: 'loc-buoho-central',
    name: 'Buoho Central Assembly',
    code: 'BHC-01',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Buoho Central',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-buoho-central'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
    notes: 'Confirm Presiding Elder, Secretary, address, and year established.',
  },
  {
    id: 'loc-sasa',
    name: 'Sasa Assembly',
    code: 'SAS-02',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Sasa',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-sasa'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
    notes: 'Confirm Presiding Elder, Secretary, and contact details.',
  },
  {
    id: 'loc-revival',
    name: 'Revival Assembly',
    code: 'REV-03',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Buoho North',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-revival'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
  {
    id: 'loc-victory',
    name: 'Victory Assembly',
    code: 'VIC-04',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Victory Area',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-victory'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
  {
    id: 'loc-english',
    name: 'English Assembly',
    code: 'ENG-05',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Buoho',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-english'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
  {
    id: 'loc-miracle',
    name: 'Miracle Assembly',
    code: 'MIR-06',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Buoho',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-miracle'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
  {
    id: 'loc-bethel',
    name: 'Bethel Assembly',
    code: 'BET-07',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Buoho',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-bethel'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
  {
    id: 'loc-wioso',
    name: 'Wioso Assembly',
    code: 'WIO-08',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Wioso',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-wioso'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
  {
    id: 'loc-atrama',
    name: 'Atrama Assembly',
    code: 'ATR-09',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Atrama',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-atrama'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
  {
    id: 'loc-ampabame',
    name: 'Ampabame Assembly',
    code: 'AMP-10',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Ampabame',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-ampabame'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
  {
    id: 'loc-bomso',
    name: 'Bomso Assembly',
    code: 'BOM-11',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Bomso',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-bomso'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
  {
    id: 'loc-maranatha',
    name: 'Maranatha Assembly',
    code: 'MAR-12',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Maranatha',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-maranatha'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
    notes: 'Presiding Elder omitted pending verification (previous name was absent from officer roster).',
  },
  {
    id: 'loc-akrowa',
    name: 'Akrowa Assembly',
    code: 'AKR-13',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Akrowa',
    presidingElderName: '',
    secretaryName: '',
    phone: '',
    officersCount: countOfficers('loc-akrowa'),
    status: 'Active',
    verificationStatus: 'Pending Verification',
  },
];

// Honest empty defaults — no fabricated members, attendance, welfare events, returns, or audit logs.
export const INITIAL_MEMBERS: Member[] = [];
export const INITIAL_ATTENDANCE: AttendanceRecord[] = [];
export const INITIAL_WELFARE_EVENTS: WelfareEvent[] = [];
export const INITIAL_RETURNS: ReportReturn[] = [];
export const INITIAL_AUDIT_LOGS: AuditLog[] = [];

export const INITIAL_MINISTRIES: Ministry[] = [
  {
    id: 'min-pemem',
    name: "PEMEM (Men's Ministry)",
    code: 'PEMEM',
    description: 'Pentecost Men’s Ministry fellowship, discipleship, and service.',
    districtId: 'dist-buoho',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'min-women',
    name: "Women's Ministry",
    code: 'WM',
    description: 'District and local women’s fellowship, mentoring, and outreach.',
    districtId: 'dist-buoho',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'min-youth',
    name: 'Youth Ministry',
    code: 'YM',
    description: 'Young adults, teens, campus ministry, and discipleship.',
    districtId: 'dist-buoho',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'min-children',
    name: "Children's Ministry",
    code: 'CM',
    description: 'Sunday school, nurture, and child-safe Christian education.',
    districtId: 'dist-buoho',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'min-evangelism',
    name: 'Evangelism Ministry',
    code: 'EV',
    description: 'Outreach campaigns, house-to-house evangelism, and new convert care.',
    districtId: 'dist-buoho',
    status: 'Active',
    createdAt: new Date().toISOString(),
  },
];

export const INITIAL_FINANCE_CATEGORIES: FinanceCategory[] = [
  { id: 'cat-inc-offering', name: 'General Offering', type: 'Income', code: 'INC-OFF', isSystem: true },
  { id: 'cat-inc-thanksgiving', name: 'Thanksgiving Offering', type: 'Income', code: 'INC-THK', isSystem: true },
  { id: 'cat-inc-missions', name: 'Missions Offering', type: 'Income', code: 'INC-MIS', isSystem: true },
  { id: 'cat-inc-building', name: 'Building / Development Fund', type: 'Income', code: 'INC-BLD', isSystem: true },
  { id: 'cat-inc-welfare', name: 'Welfare Contribution', type: 'Income', code: 'INC-WLF', isSystem: true },
  { id: 'cat-inc-donation', name: 'Special Donation', type: 'Income', code: 'INC-DON', isSystem: true },
  { id: 'cat-exp-utilities', name: 'Utilities & Maintenance', type: 'Expense', code: 'EXP-UTL', isSystem: true },
  { id: 'cat-exp-welfare', name: 'Welfare Disbursement', type: 'Expense', code: 'EXP-WLF', isSystem: true },
  { id: 'cat-exp-ministry', name: 'Ministry & Evangelism', type: 'Expense', code: 'EXP-MIN', isSystem: true },
  { id: 'cat-exp-admin', name: 'Stationery & Administration', type: 'Expense', code: 'EXP-ADM', isSystem: true },
  { id: 'cat-exp-transport', name: 'Pastoral & Visitation Transport', type: 'Expense', code: 'EXP-TRN', isSystem: true },
];

export const INITIAL_REPORT_TEMPLATES: ReportTemplate[] = [
  {
    id: 'tpl-monthly-assembly',
    name: 'Monthly Local Assembly Report',
    category: 'Administrative',
    description: 'Standard monthly reporting sheet covering attendance, membership movement, and local highlights.',
    defaultHeader: 'Monthly Local Assembly Return',
    isSystem: true,
    createdAt: new Date().toISOString(),
    fields: [
      { key: 'period', label: 'Reporting Month', type: 'text' },
      { key: 'assembly', label: 'Local Assembly', type: 'text' },
      { key: 'highlights', label: 'Ministry Highlights & Testimonies', type: 'textarea' },
      { key: 'challenges', label: 'Challenges & Prayer Requests', type: 'textarea' },
      { key: 'recommendations', label: 'Recommendations for District Council', type: 'textarea' },
    ],
  },
  {
    id: 'tpl-visitation-summary',
    name: 'Pastoral Visitation Summary',
    category: 'Visitation',
    description: 'Summary of households visited, follow-up actions, and pastoral needs observed.',
    defaultHeader: 'Pastoral Visitation Summary Report',
    isSystem: true,
    createdAt: new Date().toISOString(),
    fields: [
      { key: 'period', label: 'Visit Period', type: 'text' },
      { key: 'team', label: 'Visitation Team', type: 'text' },
      { key: 'householdsVisited', label: 'Households Visited', type: 'number' },
      { key: 'findings', label: 'Key Pastoral Observations', type: 'textarea' },
      { key: 'followUpPlan', label: 'Next Follow-Up Plan', type: 'textarea' },
    ],
  },
  {
    id: 'tpl-financial-audit',
    name: 'District Financial Review Sheet',
    category: 'Financial',
    description: 'Structured template for recording income/expense audit observations and committee sign-off.',
    defaultHeader: 'Financial Review & Audit Sheet',
    isSystem: true,
    createdAt: new Date().toISOString(),
    fields: [
      { key: 'period', label: 'Audit Period', type: 'text' },
      { key: 'scope', label: 'Assemblies Covered', type: 'text' },
      { key: 'observations', label: 'Audit Observations & Exceptions', type: 'textarea' },
      { key: 'signOffNotes', label: 'Treasurer / Auditor Notes', type: 'textarea' },
    ],
  },
];

// Clearly marked sample text for optional testing of the Welfare WhatsApp parser
export const SAMPLE_WHATSAPP_TEXT = `OFFICERS WELFARE CONTRIBUTION (SAMPLE TEST FORMAT)
Event: Appreciation for Dns. Ernestina Nketia
1. Ps. Thomas & Mrs. Eva Appiah - 200
2. Eld. Evans Kusi Worae - 100
3. Eld. Joel Osei Tutu - 100
4. Dcn. Samuel Arthur - 50
5. Dns. Constance Ampoma - 50
MoMo: Enter real district payment details
Total: GH₵500`;
