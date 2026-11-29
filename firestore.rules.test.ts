/**
 * Payload-First Security TDD specification for Firestore Rules.
 * Verifies that all 12 adversarial ("Dirty Dozen") payloads are rejected with PERMISSION_DENIED
 * against /users/{userId}, /users/{userId}/dailyLogs/{logId}, and /users/{userId}/bodyMeasurements/{measurementId}.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read of Daily Log',
    operation: 'get',
    path: '/users/alice/dailyLogs/2026-11-28',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User Read of Daily Log',
    operation: 'get',
    path: '/users/alice/dailyLogs/2026-11-28',
    auth: { uid: 'bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User List of Daily Logs',
    operation: 'list',
    path: '/users/alice/dailyLogs',
    auth: { uid: 'bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/alice/dailyLogs/2026-11-28',
    auth: { uid: 'alice', email_verified: false },
    payload: {
      userId: 'alice',
      date: '2026-11-28',
      proteinIntake: 110,
      gymAttended: true,
      cardioCompleted: false,
      gymNotes: 'Legs',
      typingClass: true,
      typingNotes: '40 WPM',
      impulseControl: true,
      sleepHours: 8.5,
      bodyWeight: 95.5,
      generalNotes: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Create',
    operation: 'create',
    path: '/users/alice/dailyLogs/2026-11-28',
    auth: { uid: 'alice', email_verified: true },
    payload: {
      userId: 'bob',
      date: '2026-11-28',
      proteinIntake: 110,
      gymAttended: true,
      cardioCompleted: false,
      gymNotes: 'Legs',
      typingClass: false,
      typingNotes: '',
      impulseControl: true,
      sleepHours: 8,
      bodyWeight: 95,
      generalNotes: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection',
    operation: 'create',
    path: '/users/alice/dailyLogs/2026-11-28',
    auth: { uid: 'alice', email_verified: true },
    payload: {
      userId: 'alice',
      date: '2026-11-28',
      proteinIntake: 110,
      gymAttended: true,
      cardioCompleted: false,
      gymNotes: 'Legs',
      typingClass: false,
      typingNotes: '',
      impulseControl: true,
      sleepHours: 8,
      bodyWeight: 95,
      generalNotes: '',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Document ID Poisoning / Date Mismatch',
    operation: 'create',
    path: `/users/alice/dailyLogs/${'x'.repeat(200)}`,
    auth: { uid: 'alice', email_verified: true },
    payload: {
      userId: 'alice',
      date: '2026-11-28',
      proteinIntake: 110,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned Subcollection Write Without Parent User Doc',
    operation: 'create',
    path: '/users/nonexistentUser/dailyLogs/2026-11-28',
    auth: { uid: 'nonexistentUser', email_verified: true },
    payload: {
      userId: 'nonexistentUser',
      date: '2026-11-28',
      proteinIntake: 100,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/users/alice/dailyLogs/2026-11-28',
    auth: { uid: 'alice', email_verified: true },
    payload: {
      userId: 'alice',
      date: '2026-11-28',
      proteinIntake: 100,
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable Field Tampering on Update',
    operation: 'update',
    path: '/users/alice/dailyLogs/2026-11-28',
    auth: { uid: 'alice', email_verified: true },
    payload: {
      date: '2026-11-29',
      userId: 'bob',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Poisoning on Update',
    operation: 'update',
    path: '/users/alice/dailyLogs/2026-11-28',
    auth: { uid: 'alice', email_verified: true },
    payload: {
      proteinIntake: 99999,
      generalNotes: 'a'.repeat(1000),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Body Measurement Range & Type Corruption',
    operation: 'create',
    path: '/users/alice/bodyMeasurements/2026-11-29',
    auth: { uid: 'alice', email_verified: true },
    payload: {
      userId: 'alice',
      date: '2026-11-29',
      checkInNumber: 'first',
      bodyWeight: -10,
      waist: -5,
    },
    expected: 'PERMISSION_DENIED',
  },
];
