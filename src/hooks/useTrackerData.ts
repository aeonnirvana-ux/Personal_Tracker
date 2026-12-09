import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  ensureUserProfile,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import {
  SPREADSHEET_BASELINE_LOGS,
  SPREADSHEET_BASELINE_MEASUREMENT,
} from '../lib/seedData';
import {
  BLUEPRINT_LIMITS,
  sanitizeDailyLogInput,
  sanitizeMeasurementInput,
  type BodyMeasurement,
  type BodyMeasurementInput,
  type DailyLog,
  type DailyLogInput,
} from '../types/tracker';

function buildDemoLogs(): DailyLog[] {
  return SPREADSHEET_BASELINE_LOGS.map((entry) => {
    const clean = sanitizeDailyLogInput(entry);
    return {
      id: clean.date,
      userId: 'demo-preview',
      ...clean,
    };
  }).sort((a, b) => b.date.localeCompare(a.date));
}

function buildDemoMeasurements(): BodyMeasurement[] {
  const clean = sanitizeMeasurementInput(SPREADSHEET_BASELINE_MEASUREMENT);
  return [
    {
      id: clean.date,
      userId: 'demo-preview',
      ...clean,
    },
  ];
}

export function useTrackerData() {
  const [user, setUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [dailyLogs, setDailyLogs] = useState<DailyLog[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);
      setAuthError(null);

      if (nextUser) {
        setIsDemoMode(false);
      }

      if (!nextUser) {
        setProfileReady(false);
        setDataLoading(false);
        return;
      }

      setDataLoading(true);
      try {
        await ensureUserProfile(nextUser);
        if (active) {
          setProfileReady(true);
        }
      } catch (err) {
        if (active) {
          setSyncError(err instanceof Error ? err.message : 'Unable to initialize your profile.');
          setDataLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user || !profileReady) return;

    const logsPath = `users/${user.uid}/dailyLogs`;
    const measPath = `users/${user.uid}/bodyMeasurements`;

    let logsLoaded = false;
    let measLoaded = false;
    const markLoaded = () => {
      if (logsLoaded && measLoaded) {
        setDataLoading(false);
      }
    };

    const logsQuery = query(
      collection(db, 'users', user.uid, 'dailyLogs'),
      where('userId', '==', user.uid)
    );

    const unsubLogs = onSnapshot(
      logsQuery,
      (snapshot) => {
        const items: DailyLog[] = snapshot.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            userId: String(raw.userId ?? user.uid),
            date: String(raw.date ?? d.id),
            proteinIntake: Number(raw.proteinIntake ?? 0),
            gymAttended: Boolean(raw.gymAttended),
            cardioCompleted: Boolean(raw.cardioCompleted),
            gymNotes: String(raw.gymNotes ?? ''),
            typingClass: Boolean(raw.typingClass),
            typingNotes: String(raw.typingNotes ?? ''),
            impulseControl: Boolean(raw.impulseControl),
            sleepHours: Number(raw.sleepHours ?? 0),
            bodyWeight:
              raw.bodyWeight === null || raw.bodyWeight === undefined
                ? null
                : Number(raw.bodyWeight),
            generalNotes: String(raw.generalNotes ?? ''),
          };
        });
        items.sort((a, b) => b.date.localeCompare(a.date));
        setDailyLogs(items);
        setSyncError(null);
        logsLoaded = true;
        markLoaded();
      },
      (error) => {
        setDataLoading(false);
        setSyncError(error.message);
        try {
          handleFirestoreError(error, OperationType.LIST, logsPath);
        } catch {
          // Structured error logged via handleFirestoreError
        }
      }
    );

    const measQuery = query(
      collection(db, 'users', user.uid, 'bodyMeasurements'),
      where('userId', '==', user.uid)
    );

    const unsubMeas = onSnapshot(
      measQuery,
      (snapshot) => {
        const items: BodyMeasurement[] = snapshot.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            userId: String(raw.userId ?? user.uid),
            date: String(raw.date ?? d.id),
            checkInNumber: Number(raw.checkInNumber ?? 1),
            bodyWeight: Number(raw.bodyWeight ?? 0),
            biceps: Number(raw.biceps ?? 0),
            chest: Number(raw.chest ?? 0),
            shoulders: Number(raw.shoulders ?? 0),
            thighs: Number(raw.thighs ?? 0),
            calves: Number(raw.calves ?? 0),
            neck: Number(raw.neck ?? 0),
            waist: Number(raw.waist ?? 0),
            notes: String(raw.notes ?? ''),
          };
        });
        items.sort((a, b) => a.date.localeCompare(b.date));
        setMeasurements(items);
        measLoaded = true;
        markLoaded();
      },
      (error) => {
        setDataLoading(false);
        setSyncError(error.message);
        try {
          handleFirestoreError(error, OperationType.LIST, measPath);
        } catch {
          // Structured error logged via handleFirestoreError
        }
      }
    );

    return () => {
      unsubLogs();
      unsubMeas();
    };
  }, [authReady, user, profileReady]);

  const enterDemoMode = useCallback(() => {
    setAuthError(null);
    setSyncError(null);
    setDailyLogs(buildDemoLogs());
    setMeasurements(buildDemoMeasurements());
    setIsDemoMode(true);
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setDailyLogs([]);
      setMeasurements([]);
      return;
    }
    try {
      await signOutUser();
      setDailyLogs([]);
      setMeasurements([]);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign out.');
    }
  }, [isDemoMode]);

  const saveDailyLog = useCallback(
    async (input: DailyLogInput): Promise<void> => {
      const clean = sanitizeDailyLogInput(input);
      if (!BLUEPRINT_LIMITS.DATE_PATTERN.test(clean.date)) {
        throw new Error('Please provide a valid date in YYYY-MM-DD format.');
      }

      if (isDemoMode && !user) {
        setDailyLogs((prev) => {
          const next = prev.filter((item) => item.date !== clean.date);
          next.push({
            id: clean.date,
            userId: 'demo-preview',
            ...clean,
          });
          return next.sort((a, b) => b.date.localeCompare(a.date));
        });
        return;
      }

      if (!user) throw new Error('Please sign in to save logs.');

      const path = `users/${user.uid}/dailyLogs/${clean.date}`;
      const docRef = doc(db, 'users', user.uid, 'dailyLogs', clean.date);

      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          await updateDoc(docRef, {
            proteinIntake: clean.proteinIntake,
            gymAttended: clean.gymAttended,
            cardioCompleted: clean.cardioCompleted,
            gymNotes: clean.gymNotes,
            typingClass: clean.typingClass,
            typingNotes: clean.typingNotes,
            impulseControl: clean.impulseControl,
            sleepHours: clean.sleepHours,
            bodyWeight: clean.bodyWeight,
            generalNotes: clean.generalNotes,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            userId: user.uid,
            date: clean.date,
            proteinIntake: clean.proteinIntake,
            gymAttended: clean.gymAttended,
            cardioCompleted: clean.cardioCompleted,
            gymNotes: clean.gymNotes,
            typingClass: clean.typingClass,
            typingNotes: clean.typingNotes,
            impulseControl: clean.impulseControl,
            sleepHours: clean.sleepHours,
            bodyWeight: clean.bodyWeight,
            generalNotes: clean.generalNotes,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, isDemoMode]
  );

  const deleteDailyLog = useCallback(
    async (dateId: string): Promise<void> => {
      if (isDemoMode && !user) {
        setDailyLogs((prev) => prev.filter((item) => item.id !== dateId && item.date !== dateId));
        return;
      }
      if (!user) throw new Error('Please sign in to delete logs.');
      const path = `users/${user.uid}/dailyLogs/${dateId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'dailyLogs', dateId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, isDemoMode]
  );

  const saveMeasurement = useCallback(
    async (input: BodyMeasurementInput): Promise<void> => {
      const clean = sanitizeMeasurementInput(input);
      if (!BLUEPRINT_LIMITS.DATE_PATTERN.test(clean.date)) {
        throw new Error('Please provide a valid date in YYYY-MM-DD format.');
      }

      if (isDemoMode && !user) {
        setMeasurements((prev) => {
          const next = prev.filter((m) => m.date !== clean.date);
          next.push({
            id: clean.date,
            userId: 'demo-preview',
            ...clean,
          });
          return next.sort((a, b) => a.date.localeCompare(b.date));
        });
        return;
      }

      if (!user) throw new Error('Please sign in to save measurements.');

      const path = `users/${user.uid}/bodyMeasurements/${clean.date}`;
      const docRef = doc(db, 'users', user.uid, 'bodyMeasurements', clean.date);

      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          await updateDoc(docRef, {
            checkInNumber: clean.checkInNumber,
            bodyWeight: clean.bodyWeight,
            biceps: clean.biceps,
            chest: clean.chest,
            shoulders: clean.shoulders,
            thighs: clean.thighs,
            calves: clean.calves,
            neck: clean.neck,
            waist: clean.waist,
            notes: clean.notes,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            userId: user.uid,
            date: clean.date,
            checkInNumber: clean.checkInNumber,
            bodyWeight: clean.bodyWeight,
            biceps: clean.biceps,
            chest: clean.chest,
            shoulders: clean.shoulders,
            thighs: clean.thighs,
            calves: clean.calves,
            neck: clean.neck,
            waist: clean.waist,
            notes: clean.notes,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, isDemoMode]
  );

  const deleteMeasurement = useCallback(
    async (dateId: string): Promise<void> => {
      if (isDemoMode && !user) {
        setMeasurements((prev) => prev.filter((m) => m.id !== dateId && m.date !== dateId));
        return;
      }
      if (!user) throw new Error('Please sign in to delete measurements.');
      const path = `users/${user.uid}/bodyMeasurements/${dateId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'bodyMeasurements', dateId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, isDemoMode]
  );

  const importSpreadsheetBaseline = useCallback(async (): Promise<void> => {
    if (isDemoMode && !user) {
      setDailyLogs(buildDemoLogs());
      setMeasurements(buildDemoMeasurements());
      return;
    }
    if (!user) throw new Error('Please sign in first.');
    const basePath = `users/${user.uid}/dailyLogs`;
    try {
      const batch = writeBatch(db);
      for (const entry of SPREADSHEET_BASELINE_LOGS) {
        const clean = sanitizeDailyLogInput(entry);
        const ref = doc(db, 'users', user.uid, 'dailyLogs', clean.date);
        const existing = await getDoc(ref);
        if (!existing.exists()) {
          batch.set(ref, {
            userId: user.uid,
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      const mClean = sanitizeMeasurementInput(SPREADSHEET_BASELINE_MEASUREMENT);
      const mRef = doc(db, 'users', user.uid, 'bodyMeasurements', mClean.date);
      const mExisting = await getDoc(mRef);
      if (!mExisting.exists()) {
        batch.set(mRef, {
          userId: user.uid,
          ...mClean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, basePath);
    }
  }, [user, isDemoMode]);

  return {
    user,
    isDemoMode,
    enterDemoMode,
    authReady,
    dataLoading,
    authError,
    syncError,
    dailyLogs,
    measurements,
    signIn: handleSignIn,
    signOut: handleSignOut,
    saveDailyLog,
    deleteDailyLog,
    saveMeasurement,
    deleteMeasurement,
    importSpreadsheetBaseline,
  };
}
