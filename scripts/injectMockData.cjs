const fs = require('fs');

const { assembliesList, officersList } = JSON.parse(fs.readFileSync('generated_data.json', 'utf8'));

// Format assemblies TypeScript code
const assembliesTS = `export const INITIAL_ASSEMBLIES: LocalAssembly[] = ` + JSON.stringify(assembliesList, null, 2) + `;\n`;

// Format officers TypeScript code
const officersTS = `// CHURCH OFFICERS (Official Ecclesiastical Directory - Alphabetical Order with Contact, Locals & Positions)\nexport const INITIAL_OFFICERS: ChurchOfficer[] = ` + JSON.stringify(officersList, null, 2) + `;\n`;

let mockData = fs.readFileSync('src/data/mockData.ts', 'utf8');

// Replace INITIAL_ASSEMBLIES
const assembliesRegex = /export const INITIAL_ASSEMBLIES: LocalAssembly\[\] = \[[\s\S]*?\n\];/;
if (!assembliesRegex.test(mockData)) {
  console.error('Could not find INITIAL_ASSEMBLIES block');
  process.exit(1);
}
mockData = mockData.replace(assembliesRegex, assembliesTS.trim());

// Replace INITIAL_OFFICERS
const officersRegex = /\/\/ CHURCH OFFICERS[\s\S]*?export const INITIAL_OFFICERS: ChurchOfficer\[\] = \[[\s\S]*?\n\];/;
if (!officersRegex.test(mockData)) {
  console.error('Could not find INITIAL_OFFICERS block');
  process.exit(1);
}
mockData = mockData.replace(officersRegex, officersTS.trim());

fs.writeFileSync('src/data/mockData.ts', mockData);
console.log('Successfully updated src/data/mockData.ts with all 13 assemblies and 135 officers!');
