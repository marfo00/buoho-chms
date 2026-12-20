# CHMS Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: No collection or document is readable or writable unless explicitly matched.
2. **Active Verified Identity**: Every client read/write requires `request.auth != null` and an active user profile document in `/users/{request.auth.uid}` with `status == 'active'`.
3. **Bootstrap Lock**: `/system/bootstrap` may only be created once when it does not already exist; once created, public first-time Superadmin initialization is permanently disabled (`allow update, delete: if false`).
4. **No Self-Assigned Roles**: Users can never create or modify `role`, `portalType`, `jurisdictionLevel`, `districtId`, `assemblyId`, `status`, or `extraPermissions` on their own `/users/{uid}` document.
5. **Four-Portal Jurisdiction Isolation**:
   - `superadmin`: System-wide read/write access.
   - `district_pastor`: Read/write authorized district-scoped records (`resource.data.districtId == myProfile().districtId`); read-only on `audit_logs` and pastoral notes within their district.
   - `district_clerk` (District Secretariat): Read/write authorized district administrative records within their district; cannot access `/members/{memberId}/pastoral_private/*` unless explicitly permitted.
   - `local_presiding_elder` / `local_secretary`: Strictly restricted to records matching BOTH `districtId` and `assemblyId`.
6. **Pastoral Notes Isolation**: Confidential pastoral/counseling notes live in `/members/{memberId}/pastoral_private/{noteId}` and are readable only by `superadmin` or `district_pastor` in the same district.
7. **Append-Only Audit Logs**: `/audit_logs/{logId}` allows `create` by active authenticated users (with `userId == request.auth.uid`) and forbids `update`/`delete` for all clients (except `superadmin` cleanup if ever required — kept immutable here).
8. **Family Relationship Integrity**: `member_relationships` documents require `personId != relatedMemberId`, valid ID patterns, matching district/assembly scope, and never delete member profiles when unlinked.
9. **Path Variable Hardening**: Every single-document `get`/`create`/`update`/`delete` validates document IDs via `isValidId(id)`.
10. **Strict List Queries**: Every `allow list` rule evaluates `resource.data` against the caller's role, `districtId`, and `assemblyId` (never blanket `allow list: if isSignedIn()`).
11. **Terminal State Locking**: Verified/Locked financial records, welfare events, and Approved returns cannot be altered by non-superadmins.
12. **No Shadow Fields / Size Bounds**: All string fields enforce `.size()` bounds and `isValid*` helpers reject unexpected fields on create and disallow unapproved keys on update.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Role Escalation**: Local secretary writes `{ role: "superadmin" }` to `/users/{ownUid}`. -> **DENIED**
2. **Duplicate Bootstrap**: Authenticated or anonymous caller attempts to overwrite `/system/bootstrap` after initialization. -> **DENIED**
3. **Cross-Assembly Member Read**: Local secretary of Assembly A reads a member doc with `localAssemblyId: "loc-assembly-b"`. -> **DENIED**
4. **Cross-District Write**: District clerk of District A creates a household with `districtId: "dist-other"`. -> **DENIED**
5. **Unauthenticated List Scrape**: Anonymous client runs `list` on `/members`. -> **DENIED**
6. **Pastoral Notes Leak**: Local secretary or district clerk reads `/members/{id}/pastoral_private/note-1`. -> **DENIED**
7. **Audit Log Tampering**: Active user calls `update` or `delete` on `/audit_logs/aud-1`. -> **DENIED**
8. **Audit Log Impersonation**: User A creates an audit log with `userId: "user-b"`. -> **DENIED**
9. **Self-Family-Relationship**: Member creates a `member_relationships` document with `personId == relatedMemberId`. -> **DENIED**
10. **ID Poisoning**: Client writes a document with ID exceeding 128 chars or containing spaces/`$`. -> **DENIED**
11. **Terminal Finance Override**: Local secretary modifies a `financial_transactions` doc whose existing `verificationStatus == "Locked"`. -> **DENIED**
12. **Shadow Field Injection**: Client creates a member doc with an arbitrary ghost field `isAdmin: true`. -> **DENIED**
