# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every user profile (`/users/{userId}`), daily log (`/users/{userId}/dailyLogs/{logId}`), and bi-weekly body measurement (`/users/{userId}/bodyMeasurements/{measurementId}`) is strictly private to the verified authenticated owner (`request.auth.uid == userId` and `request.auth.token.email_verified == true`).
2. **Master Gate Parent Integrity**: No `dailyLogs` or `bodyMeasurements` document may be created or updated unless the parent `/users/{userId}` document exists.
3. **Key & Date Consistency**: `logId` and `measurementId` must match `data.date` (`YYYY-MM-DD`) and satisfy `isValidId()`.
4. **Immutable Ownership & Temporal Integrity**: `uid`, `userId`, `date`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must strictly equal `request.time`.
5. **Bounded Payload & Type Safety**: All numeric measurements are strictly range-bounded; all string fields have explicit `.size()` maximums synchronized with `firebase-blueprint.json`; no shadow or undeclared fields are permitted.
6. **Zero Blanket List Access**: `allow list` on subcollections evaluates `resource.data.userId == request.auth.uid` without any `get()` or `exists()` lookups.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Reading `/users/alice/dailyLogs/2026-11-28` with `auth = null`.
2. **Cross-User Read**: Authenticated user `bob` reading `/users/alice/dailyLogs/2026-11-28`.
3. **Cross-User List**: Authenticated user `bob` listing `/users/alice/dailyLogs`.
4. **Unverified Email Write**: Authenticated user `alice` with `email_verified: false` creating a daily log.
5. **Identity Spoofing on Create**: User `alice` creating `/users/alice/dailyLogs/2026-11-28` with `userId: "bob"`.
6. **Shadow Field Injection**: Creating a daily log with an extra field `{ "isAdmin": true }`.
7. **ID Poisoning**: Creating a document with a 200-character junk document ID or mismatched `logId` vs `data.date`.
8. **Orphaned Subcollection Write**: Creating `/users/alice/dailyLogs/2026-11-28` when `/users/alice` does not exist.
9. **Client Timestamp Forgery**: Creating a daily log with a backdated `createdAt` instead of `request.time`.
10. **Immutable Field Tampering**: Updating a daily log to change `createdAt`, `userId`, or `date`.
11. **Value Poisoning on Update**: Updating `proteinIntake` to `"100g"` (string) or `99999` (out of range), or `generalNotes` to a 2000-character string.
12. **Measurement Out-of-Bounds / Type Corruption**: Creating a body measurement with `waist: -5` or `checkInNumber: "first"`.
