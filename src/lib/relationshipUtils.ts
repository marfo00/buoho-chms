import { Member, MemberRelationship, MemberRelationshipType } from '../types/chms';

export type FamilyCategory = 'spouse' | 'child' | 'parent' | 'other';

export interface RelationshipOption {
  value: MemberRelationshipType;
  label: string;
  group: 'Spouse' | 'Children & Grandchildren' | 'Parents & Guardians' | 'Other Relatives';
  hint?: string;
}

export const RELATIONSHIP_OPTIONS: RelationshipOption[] = [
  { value: 'Husband', label: 'Husband', group: 'Spouse' },
  { value: 'Wife', label: 'Wife', group: 'Spouse' },
  { value: 'Spouse', label: 'Spouse', group: 'Spouse' },

  { value: 'Son', label: 'Son (Biological)', group: 'Children & Grandchildren' },
  { value: 'Daughter', label: 'Daughter (Biological)', group: 'Children & Grandchildren' },
  { value: 'Adopted Son', label: 'Adopted Son', group: 'Children & Grandchildren' },
  { value: 'Adopted Daughter', label: 'Adopted Daughter', group: 'Children & Grandchildren' },
  { value: 'Step-Son', label: 'Step-Son', group: 'Children & Grandchildren' },
  { value: 'Step-Daughter', label: 'Step-Daughter', group: 'Children & Grandchildren' },
  { value: 'Grandson', label: 'Grandson', group: 'Children & Grandchildren' },
  { value: 'Granddaughter', label: 'Granddaughter', group: 'Children & Grandchildren' },
  { value: 'Grandchild', label: 'Grandchild', group: 'Children & Grandchildren' },
  { value: 'Ward', label: 'Ward (Under Care)', group: 'Children & Grandchildren' },
  { value: 'Dependent', label: 'Dependent', group: 'Children & Grandchildren' },

  { value: 'Father', label: 'Father', group: 'Parents & Guardians' },
  { value: 'Mother', label: 'Mother', group: 'Parents & Guardians' },
  { value: 'Adoptive Parent', label: 'Adoptive Parent', group: 'Parents & Guardians' },
  { value: 'Guardian', label: 'Guardian', group: 'Parents & Guardians' },
  { value: 'Grandfather', label: 'Grandfather', group: 'Parents & Guardians' },
  { value: 'Grandmother', label: 'Grandmother', group: 'Parents & Guardians' },

  { value: 'Brother', label: 'Brother', group: 'Other Relatives' },
  { value: 'Sister', label: 'Sister', group: 'Other Relatives' },
  { value: 'Relative', label: 'Relative', group: 'Other Relatives' },
  { value: 'Other', label: 'Other', group: 'Other Relatives' },
];

export interface ResolvedFamilyConnection {
  relationshipId: string;
  relationship: MemberRelationship;
  member: Member;
  /** How `member` relates to the profile owner (e.g., "Wife", "Son", "Father", "Guardian") */
  label: MemberRelationshipType;
  category: FamilyCategory;
  direction: 'direct' | 'inverse';
  isEnded: boolean;
}

export interface FamilyConnectionsBundle {
  spouses: ResolvedFamilyConnection[];
  children: ResolvedFamilyConnection[];
  parentsAndGuardians: ResolvedFamilyConnection[];
  otherRelatives: ResolvedFamilyConnection[];
  allActive: ResolvedFamilyConnection[];
  allHistorical: ResolvedFamilyConnection[];
}

/**
 * Given a stored relationship row where `personId -> relatedMemberId` has `relationshipType`
 * (meaning "`relatedMember` is `person`'s `relationshipType`"),
 * returns the reciprocal label describing "`person` is `relatedMember`'s ___".
 * Never guesses biological status for non-biological links.
 */
export function getReciprocalRelationship(
  type: MemberRelationshipType,
  subjectGender?: Member['gender']
): MemberRelationshipType {
  switch (type) {
    case 'Husband':
      return 'Wife';
    case 'Wife':
      return 'Husband';
    case 'Spouse':
      return subjectGender === 'Male' ? 'Husband' : subjectGender === 'Female' ? 'Wife' : 'Spouse';

    case 'Son':
    case 'Daughter':
      return subjectGender === 'Male' ? 'Father' : subjectGender === 'Female' ? 'Mother' : 'Guardian';

    case 'Adopted Son':
    case 'Adopted Daughter':
      return 'Adoptive Parent';

    case 'Step-Son':
    case 'Step-Daughter':
    case 'Ward':
    case 'Dependent':
      return 'Guardian';

    case 'Grandson':
    case 'Granddaughter':
    case 'Grandchild':
      return subjectGender === 'Male'
        ? 'Grandfather'
        : subjectGender === 'Female'
        ? 'Grandmother'
        : 'Relative';

    case 'Father':
    case 'Mother':
      return subjectGender === 'Male' ? 'Son' : subjectGender === 'Female' ? 'Daughter' : 'Dependent';

    case 'Adoptive Parent':
      return subjectGender === 'Male'
        ? 'Adopted Son'
        : subjectGender === 'Female'
        ? 'Adopted Daughter'
        : 'Dependent';

    case 'Guardian':
      return 'Ward';

    case 'Grandfather':
    case 'Grandmother':
      return subjectGender === 'Male'
        ? 'Grandson'
        : subjectGender === 'Female'
        ? 'Granddaughter'
        : 'Grandchild';

    case 'Brother':
    case 'Sister':
      return subjectGender === 'Male' ? 'Brother' : subjectGender === 'Female' ? 'Sister' : 'Relative';

    case 'Relative':
      return 'Relative';
    default:
      return 'Other';
  }
}

export function categorizeRelationship(type: MemberRelationshipType): FamilyCategory {
  if (type === 'Husband' || type === 'Wife' || type === 'Spouse') return 'spouse';
  if (
    type === 'Son' ||
    type === 'Daughter' ||
    type === 'Adopted Son' ||
    type === 'Adopted Daughter' ||
    type === 'Step-Son' ||
    type === 'Step-Daughter' ||
    type === 'Grandson' ||
    type === 'Granddaughter' ||
    type === 'Grandchild' ||
    type === 'Ward' ||
    type === 'Dependent'
  ) {
    return 'child';
  }
  if (
    type === 'Father' ||
    type === 'Mother' ||
    type === 'Adoptive Parent' ||
    type === 'Guardian' ||
    type === 'Grandfather' ||
    type === 'Grandmother'
  ) {
    return 'parent';
  }
  return 'other';
}

export function resolveFamilyConnections(
  memberId: string,
  allMembers: Member[],
  relationships: MemberRelationship[]
): FamilyConnectionsBundle {
  const memberById = new Map(allMembers.map((m) => [m.id, m]));
  const seenKeys = new Set<string>();
  const allActive: ResolvedFamilyConnection[] = [];
  const allHistorical: ResolvedFamilyConnection[] = [];

  for (const rel of relationships) {
    const isDirect = rel.personId === memberId;
    const isInverse = rel.relatedMemberId === memberId;
    if (!isDirect && !isInverse) continue;

    const otherId = isDirect ? rel.relatedMemberId : rel.personId;
    if (otherId === memberId) continue;

    const otherMember = memberById.get(otherId);
    if (!otherMember) continue;

    const sourceMember = memberById.get(rel.personId);
    const label = isDirect
      ? rel.relationshipType
      : getReciprocalRelationship(rel.relationshipType, sourceMember?.gender);
    const category = categorizeRelationship(label);
    const isEnded = Boolean(rel.endDate);

    // Deduplicate identical active relationship to same person
    const dedupeKey = `${otherId}:${category}:${label}:${isEnded ? 'ended' : 'active'}`;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    const conn: ResolvedFamilyConnection = {
      relationshipId: rel.id,
      relationship: rel,
      member: otherMember,
      label,
      category,
      direction: isDirect ? 'direct' : 'inverse',
      isEnded,
    };

    if (isEnded) allHistorical.push(conn);
    else allActive.push(conn);
  }

  return {
    spouses: allActive.filter((c) => c.category === 'spouse'),
    children: allActive.filter((c) => c.category === 'child'),
    parentsAndGuardians: allActive.filter((c) => c.category === 'parent'),
    otherRelatives: allActive.filter((c) => c.category === 'other'),
    allActive,
    allHistorical,
  };
}

/**
 * Prevents self-relationships, duplicate links, and contradictory direct relationships
 * (e.g., marking the same person simultaneously as Spouse and Child, or Father and Son).
 */
export function detectRelationshipConflict(
  existing: MemberRelationship[],
  personId: string,
  relatedMemberId: string,
  type: MemberRelationshipType,
  excludeRelationshipId?: string
): string | null {
  if (!personId || !relatedMemberId) {
    return 'Please select both members to link.';
  }
  if (personId === relatedMemberId) {
    return 'A member cannot be linked in a family relationship with themselves.';
  }

  const nextCategory = categorizeRelationship(type);
  for (const rel of existing) {
    if (excludeRelationshipId && rel.id === excludeRelationshipId) continue;
    if (rel.endDate) continue; // Ended relationships do not block new active links

    const samePairDirect = rel.personId === personId && rel.relatedMemberId === relatedMemberId;
    const samePairReverse = rel.personId === relatedMemberId && rel.relatedMemberId === personId;
    if (!samePairDirect && !samePairReverse) continue;

    if (samePairDirect && rel.relationshipType === type) {
      return `This exact relationship (${type}) is already recorded between these members.`;
    }

    const existingCat = samePairDirect
      ? categorizeRelationship(rel.relationshipType)
      : categorizeRelationship(getReciprocalRelationship(rel.relationshipType));

    if (
      (nextCategory === 'spouse' && (existingCat === 'child' || existingCat === 'parent')) ||
      (nextCategory === 'child' && (existingCat === 'spouse' || existingCat === 'parent')) ||
      (nextCategory === 'parent' && (existingCat === 'spouse' || existingCat === 'child'))
    ) {
      return `Conflicting relationship: these two members already have an active "${rel.relationshipType}" link. End or edit the existing link first.`;
    }

    if (samePairReverse && nextCategory === existingCat && nextCategory === 'spouse') {
      return 'This spouse relationship is already recorded from the other member’s profile.';
    }
  }

  return null;
}

export function isNonBiologicalLabel(label: MemberRelationshipType): boolean {
  return (
    label === 'Adopted Son' ||
    label === 'Adopted Daughter' ||
    label === 'Adoptive Parent' ||
    label === 'Step-Son' ||
    label === 'Step-Daughter' ||
    label === 'Ward' ||
    label === 'Dependent' ||
    label === 'Guardian'
  );
}
