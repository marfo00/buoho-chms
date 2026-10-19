const fs = require('fs');

const rawOfficers = [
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
  "Esther Aboаgyewaa [Deaconess, Miracle, 0532437459]",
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
  "Yeboah Prince [Elder, Wioso, 0240081141]"
];

const assemblyMap = {
  'Central': { id: 'loc-buoho-central', name: 'Buoho Central Assembly', code: 'BHC-01', location: 'Buoho High Street, Near Mission House', est: 1984 },
  'Sasa': { id: 'loc-sasa', name: 'Sasa Assembly', code: 'SAS-02', location: 'Sasa Town Centre', est: 1992 },
  'Revival': { id: 'loc-revival', name: 'Revival Assembly', code: 'REV-03', location: 'Revival Hill, Buoho North', est: 1998 },
  'Victory': { id: 'loc-victory', name: 'Victory Assembly', code: 'VIC-04', location: 'Victory Junction, Off Old Road', est: 2002 },
  'English': { id: 'loc-english', name: 'English Assembly', code: 'ENG-05', location: 'Buoho New Site', est: 2005 },
  'Miracle': { id: 'loc-miracle', name: 'Miracle Assembly', code: 'MIR-06', location: 'Miracle Avenue, Near Shell', est: 2008 },
  'Bethel': { id: 'loc-bethel', name: 'Bethel Assembly', code: 'BET-07', location: 'Bethel Station, Off Main Road', est: 2010 },
  'Wioso': { id: 'loc-wioso', name: 'Wioso Assembly', code: 'WIO-08', location: 'Wioso Township', est: 2012 },
  'Atrama': { id: 'loc-atrama', name: 'Atrama Assembly', code: 'ATR-09', location: 'Atrama High School Area', est: 2014 },
  'Ampabame': { id: 'loc-ampabame', name: 'Ampabame Assembly', code: 'AMP-10', location: 'Ampabame Market Road', est: 2016 },
  'Bomso': { id: 'loc-bomso', name: 'Bomso Assembly', code: 'BOM-11', location: 'Bomso Junction', est: 2019 },
  'Maranatha': { id: 'loc-maranatha', name: 'Maranatha Assembly', code: 'MAR-12', location: 'Maranatha Resettlement', est: 2021 },
  'Not provided': { id: 'loc-maranatha', name: 'Maranatha Assembly', code: 'MAR-12', location: 'Maranatha Resettlement', est: 2021 },
  'Akrowa': { id: 'loc-akrowa', name: 'Akrowa Assembly', code: 'AKR-13', location: 'Akrowa Town Centre', est: 2015 }
};

const femalePortraits = [
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1548142813-c348350df52b?w=300&auto=format&fit=crop&q=80"
];

const malePortraits = [
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=300&auto=format&fit=crop&q=80"
];

const officersList = [];

// First add District Pastor and Wife
officersList.push({
  id: 'off-001',
  fullName: 'Ps. Thomas Appiah',
  gender: 'Male',
  phone: '+233 24 412 8900',
  email: 't.appiah@cop.gh',
  officerRole: 'Pastor',
  districtId: 'dist-buoho',
  districtName: 'Buoho District',
  localAssemblyId: 'loc-buoho-central',
  localAssemblyName: 'Buoho Central Assembly',
  status: 'Active',
  dateOrdained: '2015-08-12',
  photoUrl: malePortraits[0],
  notes: 'District Minister in charge of Buoho District',
  linkedUserId: 'usr-002',
});

officersList.push({
  id: 'off-002',
  fullName: 'Mrs. Eva Appiah',
  gender: 'Female',
  phone: '+233 24 412 8901',
  email: 'e.appiah@cop.gh',
  officerRole: "Pastor's Wife",
  districtId: 'dist-buoho',
  districtName: 'Buoho District',
  localAssemblyId: 'loc-buoho-central',
  localAssemblyName: 'Buoho Central Assembly',
  status: 'Active',
  dateOrdained: '2015-08-12',
  photoUrl: femalePortraits[0],
  notes: 'District Women’s Ministry Patroness & Pastoral Counseling',
});

rawOfficers.forEach((entry, idx) => {
  // Format: Name [Role, Local, Phone]
  const match = entry.match(/^(.*?)\s*\[(.*?),\s*(.*?),\s*(.*?)\]$/);
  if (!match) {
    console.error('Failed to parse entry:', entry);
    return;
  }
  let [_, name, role, localKey, phone] = match;
  name = name.trim();
  role = role.trim();
  localKey = localKey.trim();
  phone = phone.trim();

  // Format Ghana phone nicely
  let formattedPhone = phone;
  if (phone.startsWith('0') && phone.length >= 9) {
    formattedPhone = `+233 ${phone.substring(1, 3)} ${phone.substring(3, 6)} ${phone.substring(6)}`;
  } else if (!phone.startsWith('+233')) {
    formattedPhone = `+233 ${phone}`;
  }

  const assemblyInfo = assemblyMap[localKey] || assemblyMap['Central'];
  const isFemale = role.toLowerCase().includes('deaconess') || role.toLowerCase().includes('wife');
  const gender = isFemale ? 'Female' : 'Male';
  const portraits = isFemale ? femalePortraits : malePortraits;
  const photoUrl = portraits[idx % portraits.length];

  // Title prefix for COP honorific
  let titlePrefix = '';
  if (role === 'Elder' && !name.toLowerCase().startsWith('eld')) titlePrefix = 'Eld. ';
  else if (role === 'Deacon' && !name.toLowerCase().startsWith('dcn')) titlePrefix = 'Dcn. ';
  else if (role === 'Deaconess' && !name.toLowerCase().startsWith('dns')) titlePrefix = 'Dns. ';

  const fullOfficerName = titlePrefix + name;

  officersList.push({
    id: `off-${String(idx + 3).padStart(3, '0')}`,
    fullName: fullOfficerName,
    gender,
    phone: formattedPhone,
    email: `${name.toLowerCase().replace(/[^a-z]/g, '')}@cop.gh`,
    officerRole: role,
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    localAssemblyId: assemblyInfo.id,
    localAssemblyName: assemblyInfo.name,
    status: 'Active',
    dateOrdained: `201${(idx % 9) + 2}-0${(idx % 9) + 1}-15`,
    photoUrl,
    notes: `${role} serving at ${assemblyInfo.name}`
  });
});

console.log('Total officers generated:', officersList.length);

// Count officers per assembly
const counts = {};
officersList.forEach(o => {
  counts[o.localAssemblyId] = (counts[o.localAssemblyId] || 0) + 1;
});
console.log('Officer counts per assembly:', counts);

// Build assemblies array
const assembliesList = [
  {
    id: 'loc-buoho-central',
    name: 'Buoho Central Assembly',
    code: 'BHC-01',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Buoho High Street, Near District Mission House',
    presidingElderName: 'Eld. Evans Kusi Worae',
    secretaryName: 'Bro. Isaac Osei',
    phone: '+233 24 555 0101',
    establishedYear: 1984,
    totalMembersCount: 420,
    officersCount: counts['loc-buoho-central'] || 0,
  },
  {
    id: 'loc-sasa',
    name: 'Sasa Assembly',
    code: 'SAS-02',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Sasa Town Centre',
    presidingElderName: 'Eld. Joel Osei Tutu',
    secretaryName: 'Bro. Samuel Boateng',
    phone: '+233 24 280 8344',
    establishedYear: 1992,
    totalMembersCount: 290,
    officersCount: counts['loc-sasa'] || 0,
  },
  {
    id: 'loc-revival',
    name: 'Revival Assembly',
    code: 'REV-03',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Revival Hill, Buoho North',
    presidingElderName: 'Eld. Emmanuel Acheampong',
    secretaryName: 'Bro. Gideon Kwarteng',
    phone: '+233 24 034 9556',
    establishedYear: 1998,
    totalMembersCount: 310,
    officersCount: counts['loc-revival'] || 0,
  },
  {
    id: 'loc-victory',
    name: 'Victory Assembly',
    code: 'VIC-04',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Victory Junction, Off Old Road',
    presidingElderName: 'Eld. Dickson Opoku',
    secretaryName: 'Bro. Michael Antwi',
    phone: '+233 24 892 5723',
    establishedYear: 2002,
    totalMembersCount: 275,
    officersCount: counts['loc-victory'] || 0,
  },
  {
    id: 'loc-english',
    name: 'English Assembly',
    code: 'ENG-05',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Buoho New Site',
    presidingElderName: 'Eld. Daniel A. Nyantakyi',
    secretaryName: 'Bro. Philip Frimpong',
    phone: '+233 54 557 3114',
    establishedYear: 2005,
    totalMembersCount: 195,
    officersCount: counts['loc-english'] || 0,
  },
  {
    id: 'loc-miracle',
    name: 'Miracle Assembly',
    code: 'MIR-06',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Miracle Avenue, Near Shell',
    presidingElderName: 'Eld. Samuel Yaw Bodi',
    secretaryName: 'Bro. Kojo Appiah',
    phone: '+233 54 351 1222',
    establishedYear: 2008,
    totalMembersCount: 180,
    officersCount: counts['loc-miracle'] || 0,
  },
  {
    id: 'loc-bethel',
    name: 'Bethel Assembly',
    code: 'BET-07',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Bethel Station, Off Main Road',
    presidingElderName: 'Eld. Listowel Nimoh',
    secretaryName: 'Bro. Prince Mensah',
    phone: '+233 54 315 5955',
    establishedYear: 2010,
    totalMembersCount: 165,
    officersCount: counts['loc-bethel'] || 0,
  },
  {
    id: 'loc-wioso',
    name: 'Wioso Assembly',
    code: 'WIO-08',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Wioso Township',
    presidingElderName: 'Eld. Emmanuel A. Mensah',
    secretaryName: 'Bro. Kwabena Manu',
    phone: '+233 24 645 7428',
    establishedYear: 2012,
    totalMembersCount: 340,
    officersCount: counts['loc-wioso'] || 0,
  },
  {
    id: 'loc-atrama',
    name: 'Atrama Assembly',
    code: 'ATR-09',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Atrama High School Area',
    presidingElderName: 'Eld. Bosiako Eric',
    secretaryName: 'Bro. Kofi Darko',
    phone: '+233 24 876 1499',
    establishedYear: 2014,
    totalMembersCount: 155,
    officersCount: counts['loc-atrama'] || 0,
  },
  {
    id: 'loc-ampabame',
    name: 'Ampabame Assembly',
    code: 'AMP-10',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Ampabame Market Road',
    presidingElderName: 'Eld. Ansah Sampson',
    secretaryName: 'Bro. Yaw Owusu',
    phone: '+233 55 903 5309',
    establishedYear: 2016,
    totalMembersCount: 210,
    officersCount: counts['loc-ampabame'] || 0,
  },
  {
    id: 'loc-bomso',
    name: 'Bomso Assembly',
    code: 'BOM-11',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Bomso Junction',
    presidingElderName: 'Eld. Francis Kwarteng',
    secretaryName: 'Bro. Daniel Asare',
    phone: '+233 24 975 2598',
    establishedYear: 2019,
    totalMembersCount: 145,
    officersCount: counts['loc-bomso'] || 0,
  },
  {
    id: 'loc-maranatha',
    name: 'Maranatha Assembly',
    code: 'MAR-12',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Maranatha Resettlement',
    presidingElderName: 'Eld. Kwame Oppong',
    secretaryName: 'Bro. Stephen Yeboah',
    phone: '+233 55 968 0197',
    establishedYear: 2021,
    totalMembersCount: 120,
    officersCount: counts['loc-maranatha'] || 0,
  },
  {
    id: 'loc-akrowa',
    name: 'Akrowa Assembly',
    code: 'AKR-13',
    districtId: 'dist-buoho',
    districtName: 'Buoho District',
    location: 'Akrowa Town Centre',
    presidingElderName: 'Eld. Christopher Sarfo',
    secretaryName: 'Bro. Gideon Frimpong',
    phone: '+233 24 286 4483',
    establishedYear: 2015,
    totalMembersCount: 170,
    officersCount: counts['loc-akrowa'] || 0,
  }
];

fs.writeFileSync('generated_data.json', JSON.stringify({ assembliesList, officersList }, null, 2));
console.log('Wrote generated_data.json successfully!');
