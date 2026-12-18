# TRINETRA Firestore Security Specification

## 1. Data Invariants

1. **Strict Owner Isolation (PII & Sensitive Evidence)**: Every user document (`/users/{userId}`) and every subcollection record (`/users/{userId}/reports/{reportId}`, `/users/{userId}/evidence/{evidenceId}`, `/users/{userId}/incidents/{incidentId}`) is strictly scoped to `request.auth.uid == userId` with `request.auth.token.email_verified == true`. No cross-user read, list, create, update, or delete is permitted.
2. **Master Gate Integrity**: Subcollection documents cannot be created unless the parent `/users/{userId}` document exists and its `uid` matches `request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `uid`, `ownerUid`, `id`, and `createdAt` are immutable once created. `createdAt` and `updatedAt` must strictly equal `request.time`.
4. **No Raw Media Blobs or Shadow Fields**: Exact allowlists (`keys().hasOnly(...)` and `keys().hasAll(...)`) reject unknown fields (e.g., `previewDataUrl`, `isAdmin`, `role`), oversized strings, oversized arrays, and malformed IDs.
5. **Immutable Forensic & Evidence Logs**: Reports, evidence records, and incident logs are append-only + owner-deletable (no client mutation after creation).

## 2. The "Dirty Dozen" Attack Payloads

1. **Unauthenticated Profile Read**: Anonymous `get(/users/alice)` -> DENIED.
2. **Cross-User PII Read**: Authenticated `bob` calls `get(/users/alice)` -> DENIED.
3. **Cross-User Subcollection List**: Authenticated `bob` queries `list(/users/alice/evidence)` -> DENIED.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `set(/users/u1, ...)` -> DENIED.
5. **Self-Assigned Privilege Shadow Field**: User `alice` creates `/users/alice` with `{ ..., role: 'admin', isAdmin: true }` -> DENIED.
6. **Spoofed Owner UID on Subcollection**: User `alice` creates `/users/alice/reports/RPT-1` with `ownerUid: 'bob'` -> DENIED.
7. **ID Poisoning Attack**: User `alice` creates `/users/alice/reports/../../evil` or 500-char doc ID -> DENIED by `isValidId()`.
8. **Spoofed Client Timestamp**: User `alice` creates `/users/alice/evidence/EVD-1` with `createdAt: '2020-01-01T00:00:00Z'` instead of `request.time` -> DENIED.
9. **Orphan Subcollection Write (No Parent Profile)**: Authenticated `alice` creates `/users/alice/incidents/INC-1` before `/users/alice` exists -> DENIED by Master Gate `exists()`.
10. **Raw Media Blob Injection**: User `alice` tries to write `previewDataUrl` inside `/users/alice/evidence/EVD-1` -> DENIED by `hasOnly(...)`.
11. **Array Flood Attack**: User `alice` writes 500 URLs in `urls` on `/users/alice/incidents/INC-1` -> DENIED by `urls.size() <= 20`.
12. **Immutable Profile UID Mutation**: User `alice` updates `/users/alice` changing `uid` or `createdAt` -> DENIED by `affectedKeys().hasOnly(...)` + immutability check.
