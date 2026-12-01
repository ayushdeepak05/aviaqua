# AviAqua Firestore Security Specification

## 1. Data Invariants
1. **Ownership Isolation**: Every `Section`, `Species`, `Reading`, and `Alert` document belongs strictly to `ownerId == request.auth.uid`. Cross-user reads, queries, updates, and deletes are rejected.
2. **Verified Identity**: Write operations require a signed-in user whose Firebase Auth token is either email-verified (`request.auth.token.email_verified == true`) or an active anonymous session (`request.auth.token.firebase.sign_in_provider == 'anonymous'`).
3. **Referential Integrity**: Every `Reading` and `Alert` must reference an existing `Section` in `/sections/{sectionId}` owned by the same `request.auth.uid`.
4. **Immutable Ownership & Creation Metadata**: `ownerId`, `id`, `sectionId`, and `createdAt` (or `timestamp` on immutable readings/alerts) cannot be altered after creation.
5. **Terminal Resolution Lock on Alerts**: Once an `Alert` reaches `resolved == true`, subsequent updates are blocked so audit history remains tamper-proof.
6. **Temporal Integrity**: `createdAt`, `updatedAt`, `waterChangedAt`, and reading/alert `timestamp` values on writes must equal `request.time` (server timestamps).
7. **Volumetric & Regex Hardening**: Document IDs must match `^[a-zA-Z0-9_-]+$` and stay `<= 128` characters. Strings enforce strict `.size()` bounds and numeric fields enforce physical domain ranges (`ph` 0..14, `tds` 0..10000, `temperature` -10..80, `birdCount` 1..100000).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Section Create**: `{ id: "sec_1", ownerId: "other_uid", name: "Section A", ... }` -> `PERMISSION_DENIED` (`ownerId != request.auth.uid`).
2. **Ghost / Shadow Field Injection**: `{ id: "sec_1", ownerId: "<uid>", ..., isAdmin: true }` -> `PERMISSION_DENIED` (`keys().hasOnly(...)` blocks extra fields).
3. **Unverified / Forged Timestamp on Reading**: `{ ..., timestamp: "2026-01-01T00:00:00Z" }` -> `PERMISSION_DENIED` (`timestamp == request.time` fails).
4. **Oversized ID Poisoning**: Document ID of 200 `'a'` characters -> `PERMISSION_DENIED` (`isValidId` rejects `> 128` chars).
5. **Blanket List Scraping**: `getDocs(collection(db, 'sections'))` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED` (`allow list` checks `resource.data.ownerId == request.auth.uid`).
6. **Orphaned Reading Creation**: Reading pointing to `sectionId: "non_existent_sec"` -> `PERMISSION_DENIED` (`get(/sections/...)` existence and owner check fails).
7. **Cross-Tenant Reading Hijack**: Reading pointing to a `sectionId` owned by another user -> `PERMISSION_DENIED` (`section.data.ownerId != request.auth.uid`).
8. **Type Poisoning on Species Update**: `{ idealPhMin: "seven", verified: true, notes: "Lab", updatedAt: serverTimestamp() }` -> `PERMISSION_DENIED` (`isValidSpecies` enforces `number`).
9. **Empty Verified Notes Bypass**: `{ verified: true, notes: "", idealPhMin: 6.5, ... }` -> `PERMISSION_DENIED` (verified species requires non-empty source notes `notes.size() >= 3`).
10. **Immutable Field Tampering**: Updating `sections/{id}` with `{ ownerId: "attacker" }` or `{ createdAt: request.time }` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)` & immutability checks reject).
11. **Re-opening Resolved Alert**: Updating `alerts/{id}` where `existing().resolved == true` back to `resolved: false` -> `PERMISSION_DENIED` (terminal state lock).
12. **Invalid Source Enum on Reading**: `{ ..., source: "manual_override" }` -> `PERMISSION_DENIED` (`source in ['simulated', 'sensor']` rejects).
