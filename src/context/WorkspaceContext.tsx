import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signOut as firebaseSignOut,
  signInWithPopup,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import {
  EvidenceItem,
  ForensicReport,
  IncidentRecord,
  PhotoMisuseInvestigation,
  UserProfile,
  UserSettings,
} from '../types/trinetra';

interface WorkspaceContextValue {
  authReady: boolean;
  isGoogleAuthenticated: boolean;
  isStage1SessionActive: boolean;
  profile: UserProfile;
  settings: UserSettings;
  reports: ForensicReport[];
  evidence: EvidenceItem[];
  incidents: IncidentRecord[];
  investigations: PhotoMisuseInvestigation[];
  signInWithGoogle: () => Promise<User>;
  enterStage1Preview: (customIdentity?: { displayName?: string; email?: string }) => void;
  signOutStage1: () => Promise<void>;
  addReport: (report: ForensicReport) => void;
  deleteReport: (id: string) => void;
  addEvidence: (item: EvidenceItem) => void;
  deleteEvidence: (id: string) => void;
  addIncident: (record: IncidentRecord) => void;
  deleteIncident: (id: string) => void;
  addInvestigation: (investigation: PhotoMisuseInvestigation) => void;
  deleteInvestigation: (id: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  clearAllLocalData: () => Promise<void>;
}

const STORAGE_KEYS = {
  session: 'trinetra_s1_session',
  profile: 'trinetra_s1_profile',
  settings: 'trinetra_s1_settings',
  reports: 'trinetra_s1_reports',
  evidence: 'trinetra_s1_evidence',
  incidents: 'trinetra_s1_incidents',
  investigations: 'trinetra_s1_investigations',
};

const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Workspace Reviewer',
  email: 'reviewer@trinetra.local',
  region: 'India',
  preferredLanguage: 'English',
  sessionMode: 'stage1_local_preview',
  joinedAt: new Date().toISOString(),
};

const DEFAULT_SETTINGS: UserSettings = {
  autoClearPreviewsOnExit: true,
  consentBeforeServerUpload: true,
  includeUncertaintyDisclaimerInExports: true,
  reducedMotionPreferred: false,
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function timestampToIso(value: unknown, fallbackIso?: string): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return fallbackIso || new Date().toISOString();
}

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  const [isStage1SessionActive, setIsStage1SessionActive] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.session, false)
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    readStorage<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );
  const [settings, setSettings] = useState<UserSettings>(() =>
    readStorage<UserSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );
  const [reports, setReports] = useState<ForensicReport[]>(() =>
    readStorage<ForensicReport[]>(STORAGE_KEYS.reports, [])
  );
  const [evidence, setEvidence] = useState<EvidenceItem[]>(() =>
    readStorage<EvidenceItem[]>(STORAGE_KEYS.evidence, [])
  );
  const [incidents, setIncidents] = useState<IncidentRecord[]>(() =>
    readStorage<IncidentRecord[]>(STORAGE_KEYS.incidents, [])
  );
  const [investigations, setInvestigations] = useState<PhotoMisuseInvestigation[]>(() =>
    readStorage<PhotoMisuseInvestigation[]>(STORAGE_KEYS.investigations, [])
  );

  // Sync Firebase Auth state & load private Firestore workspace
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);

      if (!user) {
        setAuthReady(true);
        return;
      }

      // Immediately surface authenticated Google identity before awaiting Firestore sync
      setProfile((prev) => ({
        ...prev,
        uid: user.uid,
        displayName: user.displayName || prev.displayName || 'TRINETRA User',
        email: user.email || prev.email || '',
        photoURL: user.photoURL || undefined,
        sessionMode: 'firebase_google',
      }));
      setIsStage1SessionActive(true);

      const userPath = `users/${user.uid}`;
      try {
        const userRef = doc(db, 'users', user.uid);
        let userSnap;
        try {
          userSnap = await getDoc(userRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, userPath);
        }

        if (!userSnap.exists()) {
          const newProfilePayload = {
            uid: user.uid,
            displayName: (user.displayName || 'TRINETRA User').slice(0, 120),
            email: (user.email || 'user@trinetra.app').slice(0, 254),
            region: 'India',
            preferredLanguage: 'English',
            autoClearPreviewsOnExit: DEFAULT_SETTINGS.autoClearPreviewsOnExit,
            consentBeforeServerUpload: DEFAULT_SETTINGS.consentBeforeServerUpload,
            includeUncertaintyDisclaimerInExports:
              DEFAULT_SETTINGS.includeUncertaintyDisclaimerInExports,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(userRef, newProfilePayload);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, userPath);
          }

          setProfile({
            uid: user.uid,
            displayName: newProfilePayload.displayName,
            email: newProfilePayload.email,
            photoURL: user.photoURL || undefined,
            region: newProfilePayload.region,
            preferredLanguage: newProfilePayload.preferredLanguage,
            sessionMode: 'firebase_google',
            joinedAt: new Date().toISOString(),
          });
          setSettings(DEFAULT_SETTINGS);
        } else {
          const data = userSnap.data();
          setProfile({
            uid: user.uid,
            displayName: String(data.displayName || user.displayName || 'TRINETRA User'),
            email: String(data.email || user.email || ''),
            photoURL: user.photoURL || undefined,
            region: String(data.region || 'India'),
            preferredLanguage: String(data.preferredLanguage || 'English'),
            sessionMode: 'firebase_google',
            joinedAt: timestampToIso(data.createdAt),
          });
          setSettings((prev) => ({
            ...prev,
            autoClearPreviewsOnExit:
              typeof data.autoClearPreviewsOnExit === 'boolean'
                ? data.autoClearPreviewsOnExit
                : DEFAULT_SETTINGS.autoClearPreviewsOnExit,
            consentBeforeServerUpload:
              typeof data.consentBeforeServerUpload === 'boolean'
                ? data.consentBeforeServerUpload
                : DEFAULT_SETTINGS.consentBeforeServerUpload,
            includeUncertaintyDisclaimerInExports:
              typeof data.includeUncertaintyDisclaimerInExports === 'boolean'
                ? data.includeUncertaintyDisclaimerInExports
                : DEFAULT_SETTINGS.includeUncertaintyDisclaimerInExports,
          }));
        }

        const reportsPath = `users/${user.uid}/reports`;
        const evidencePath = `users/${user.uid}/evidence`;
        const incidentsPath = `users/${user.uid}/incidents`;
        const investigationsPath = `users/${user.uid}/investigations`;

        const [reportsSnap, evidenceSnap, incidentsSnap, investigationsSnap] = await Promise.all([
          getDocs(
            query(collection(db, reportsPath), where('ownerUid', '==', user.uid), limit(50))
          ).catch((err) => handleFirestoreError(err, OperationType.LIST, reportsPath)),
          getDocs(
            query(collection(db, evidencePath), where('ownerUid', '==', user.uid), limit(50))
          ).catch((err) => handleFirestoreError(err, OperationType.LIST, evidencePath)),
          getDocs(
            query(collection(db, incidentsPath), where('ownerUid', '==', user.uid), limit(50))
          ).catch((err) => handleFirestoreError(err, OperationType.LIST, incidentsPath)),
          getDocs(
            query(collection(db, investigationsPath), where('ownerUid', '==', user.uid), limit(50))
          ).catch((err) => handleFirestoreError(err, OperationType.LIST, investigationsPath)),
        ]);

        const loadedReports: ForensicReport[] = reportsSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              title: String(data.title || ''),
              analysisType: data.analysisType,
              createdAt: timestampToIso(data.createdAt),
              status: data.status,
              assessmentLabel: data.assessmentLabel,
              fileInfo: {
                fileName: String(data.fileName || ''),
                mimeType: String(data.mimeType || ''),
                fileSizeBytes: Number(data.fileSizeBytes || 0),
                lastModifiedIso: String(data.lastModifiedIso || ''),
                sha256: String(data.sha256 || ''),
                ...(data.dimensions ? { dimensions: String(data.dimensions) } : {}),
                ...(typeof data.durationSeconds === 'number'
                  ? { durationSeconds: data.durationSeconds }
                  : {}),
                metadataMarkers: [],
              },
              technicalObservations: Array.isArray(data.technicalObservations)
                ? data.technicalObservations.map(String)
                : [],
              manipulationIndicators: Array.isArray(data.manipulationIndicators)
                ? data.manipulationIndicators.map(String)
                : [],
              detectorOutput: String(data.detectorOutput || ''),
              confidenceNote: String(data.confidenceNote || ''),
              limitations: Array.isArray(data.limitations) ? data.limitations.map(String) : [],
              nextSteps: Array.isArray(data.nextSteps) ? data.nextSteps.map(String) : [],
              geminiExplanationStatus: String(data.geminiExplanationStatus || ''),
            } as ForensicReport;
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        const loadedEvidence: EvidenceItem[] = evidenceSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              caseReference: String(data.caseReference || ''),
              title: String(data.title || ''),
              description: String(data.description || ''),
              incidentDate: String(data.incidentDate || ''),
              createdAt: timestampToIso(data.createdAt),
              ...(data.fileName ? { fileName: String(data.fileName) } : {}),
              ...(data.fileType ? { fileType: String(data.fileType) } : {}),
              ...(typeof data.fileSizeBytes === 'number'
                ? { fileSizeBytes: data.fileSizeBytes }
                : {}),
              ...(data.sha256 ? { sha256: String(data.sha256) } : {}),
            } as EvidenceItem;
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        const loadedIncidents: IncidentRecord[] = incidentsSnap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              caseReference: String(data.caseReference || ''),
              incidentDate: String(data.incidentDate || ''),
              platform: String(data.platform || ''),
              description: String(data.description || ''),
              urls: Array.isArray(data.urls) ? data.urls.map(String) : [],
              evidenceReference: String(data.evidenceReference || ''),
              additionalNotes: String(data.additionalNotes || ''),
              createdAt: timestampToIso(data.createdAt),
            } as IncidentRecord;
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        const loadedInvestigations: PhotoMisuseInvestigation[] = investigationsSnap.docs
          .map((d) => {
            const data = d.data();
            const faceSimilarityScore =
              typeof data.faceSimilarityScore === 'number' ? data.faceSimilarityScore : null;
            const aiGeneratedScorePercent =
              typeof data.aiGeneratedScorePercent === 'number'
                ? data.aiGeneratedScorePercent
                : null;
            const deepfakeScorePercent =
              typeof data.deepfakeScorePercent === 'number' ? data.deepfakeScorePercent : null;

            return {
              id: String(data.id || d.id),
              title: String(data.title || 'Photo Misuse Investigation'),
              createdAt: timestampToIso(data.createdAt),
              originalFileName: String(data.originalFileName || ''),
              originalSha256: String(data.originalSha256 || ''),
              suspiciousFileName: String(data.suspiciousFileName || ''),
              suspiciousSha256: String(data.suspiciousSha256 || ''),
              exactBinaryMatch: Boolean(data.exactBinaryMatch),
              aspectRatioMismatch: false,
              ephemeralMediaOnly: true,
              faceSimilarity: {
                status: (data.faceStatus === 'completed' ? 'completed' : 'unavailable') as
                  | 'completed'
                  | 'unavailable',
                displayLabel: String(data.faceDisplayLabel || 'Detection Unavailable'),
                provider: String(data.faceProvider || 'None configured'),
                similarityScore: faceSimilarityScore,
                thresholds: null,
                originalFacesDetected: null,
                suspiciousFacesDetected: null,
                qualityAssessment: {
                  originalQuality: 'Saved summary only (raw photos not stored in cloud)',
                  suspiciousQuality: 'Saved summary only (raw photos not stored in cloud)',
                  lightingAngleNotes: '',
                  comparisonFeasible: null,
                  feasibilityReason: '',
                },
                visualNotes: Array.isArray(data.visualNotes) ? data.visualNotes.map(String) : [],
                summary: String(data.faceSummary || ''),
              },
              aiGeneration: {
                status: (data.aiStatus === 'completed' ? 'completed' : 'unavailable') as
                  | 'completed'
                  | 'unavailable',
                displayLabel: String(data.aiDisplayLabel || 'Detection Unavailable'),
                provider: String(data.aiProvider || 'None configured'),
                aiGeneratedScorePercent,
                qualitativeIndicators: Array.isArray(data.aiIndicators)
                  ? data.aiIndicators.map(String)
                  : [],
                summary: String(data.aiSummary || ''),
              },
              manipulation: {
                status: (deepfakeScorePercent !== null ? 'completed' : 'unavailable') as
                  | 'completed'
                  | 'unavailable',
                displayLabel:
                  deepfakeScorePercent !== null ? 'Detector Score Returned' : 'Detection Unavailable',
                provider: String(data.aiProvider || 'None configured'),
                deepfakeScorePercent,
                elaMeanResidual: Number(data.elaMeanResidual || 0),
                elaMaxResidual: 0,
                qualitativeIndicators: Array.isArray(data.manipulationIndicators)
                  ? data.manipulationIndicators.map(String)
                  : [],
                summary:
                  'Loaded from saved structured record. Re-upload photographs to regenerate the visual ELA heatmap.',
              },
              pixelComparison: {
                meanRgbDifferencePercent: Number(data.pixelMeanDiffPercent || 0),
                changedRegionRatioPercent: Number(data.pixelChangedRegionPercent || 0),
                note: 'RGB difference percentages measure pixel changes only and are never interpreted as AI-generation probability.',
              },
              metadataFindings: {
                anomalyCount: Number(data.metadataAnomalyCount || 0),
                c2paDetected: Boolean(data.c2paDetected),
                findingsSummary: Array.isArray(data.metadataFindings)
                  ? data.metadataFindings.map(String)
                  : [],
              },
              evidenceRegions: {
                regions: [],
                regionsSummary: Array.isArray(data.highlightedRegionsSummary)
                  ? data.highlightedRegionsSummary.map(String)
                  : [],
              },
              overallSummary: String(data.overallSummary || ''),
              limitations: Array.isArray(data.limitations) ? data.limitations.map(String) : [],
              nextSteps: Array.isArray(data.nextSteps) ? data.nextSteps.map(String) : [],
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

        setReports(loadedReports);
        setEvidence(loadedEvidence);
        setIncidents(loadedIncidents);
        setInvestigations(loadedInvestigations);
        setIsStage1SessionActive(true);
      } catch (err) {
        console.error('Failed to initialize Firebase workspace:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Persist local preview state only after auth initializes and when not signed in with Firebase
  useEffect(() => {
    if (!authReady || firebaseUser) return;
    try {
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(isStage1SessionActive));
    } catch {
      // Ignore quota errors
    }
  }, [authReady, isStage1SessionActive, firebaseUser]);

  useEffect(() => {
    if (!authReady || firebaseUser) return;
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore quota errors
    }
  }, [authReady, profile, firebaseUser]);

  useEffect(() => {
    if (!authReady || firebaseUser) return;
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [authReady, settings, firebaseUser]);

  useEffect(() => {
    if (!authReady || firebaseUser) return;
    try {
      localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(reports));
    } catch {
      // Ignore quota errors
    }
  }, [authReady, reports, firebaseUser]);

  useEffect(() => {
    if (!authReady || firebaseUser) return;
    try {
      const sanitizedEvidence = settings.autoClearPreviewsOnExit
        ? evidence.map(({ previewDataUrl: _omit, ...rest }) => rest)
        : evidence;
      localStorage.setItem(STORAGE_KEYS.evidence, JSON.stringify(sanitizedEvidence));
    } catch {
      // Ignore quota errors
    }
  }, [authReady, evidence, settings.autoClearPreviewsOnExit, firebaseUser]);

  useEffect(() => {
    if (!authReady || firebaseUser) return;
    try {
      localStorage.setItem(STORAGE_KEYS.incidents, JSON.stringify(incidents));
    } catch {
      // Ignore quota errors
    }
  }, [authReady, incidents, firebaseUser]);

  useEffect(() => {
    if (!authReady || firebaseUser) return;
    try {
      // Strip image data URLs and preview object URLs before saving to browser storage
      const sanitized = investigations.map((inv) => ({
        ...inv,
        ephemeralMediaOnly: true,
        manipulation: { ...inv.manipulation, elaHeatmapDataUrl: undefined },
        pixelComparison: {
          ...inv.pixelComparison,
          diffHeatmapDataUrl: undefined,
          annotatedDiffDataUrl: undefined,
        },
        evidenceRegions: {
          ...inv.evidenceRegions,
          originalPreviewUrl: undefined,
          suspiciousPreviewUrl: undefined,
        },
      }));
      localStorage.setItem(STORAGE_KEYS.investigations, JSON.stringify(sanitized));
    } catch {
      // Ignore quota errors
    }
  }, [authReady, investigations, firebaseUser]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      authReady,
      isGoogleAuthenticated: Boolean(firebaseUser),
      isStage1SessionActive: Boolean(firebaseUser) || isStage1SessionActive,
      profile,
      settings,
      reports,
      evidence,
      incidents,
      investigations,
      signInWithGoogle: async () => {
        const credential = await signInWithPopup(auth, googleProvider);
        const signedInUser = credential.user;
        setFirebaseUser(signedInUser);
        setProfile((prev) => ({
          ...prev,
          uid: signedInUser.uid,
          displayName: signedInUser.displayName || 'TRINETRA User',
          email: signedInUser.email || '',
          photoURL: signedInUser.photoURL || undefined,
          sessionMode: 'firebase_google',
        }));
        setIsStage1SessionActive(true);
        setAuthReady(true);
        return signedInUser;
      },
      enterStage1Preview: (customIdentity) => {
        if (customIdentity?.displayName || customIdentity?.email) {
          setProfile((prev) => ({
            ...prev,
            displayName: customIdentity.displayName?.trim() || prev.displayName,
            email: customIdentity.email?.trim() || prev.email,
            sessionMode: 'stage1_local_preview',
          }));
        }
        setIsStage1SessionActive(true);
      },
      signOutStage1: async () => {
        if (auth.currentUser) {
          await firebaseSignOut(auth);
        }
        setFirebaseUser(null);
        setIsStage1SessionActive(false);
        setProfile(DEFAULT_PROFILE);
        setSettings(DEFAULT_SETTINGS);
        setReports([]);
        setEvidence([]);
        setIncidents([]);
        setInvestigations([]);
        try {
          localStorage.removeItem(STORAGE_KEYS.session);
        } catch {
          // Ignore storage errors
        }
      },
      addReport: (report) => {
        setReports((prev) => [report, ...prev]);

        const uid = auth.currentUser?.uid;
        if (uid) {
          const path = `users/${uid}/reports/${report.id}`;
          const payload: Record<string, unknown> = {
            id: report.id.slice(0, 128),
            ownerUid: uid,
            title: report.title.slice(0, 240),
            analysisType: report.analysisType,
            status: report.status,
            assessmentLabel: report.assessmentLabel.slice(0, 120),
            fileName: report.fileInfo.fileName.slice(0, 260),
            mimeType: report.fileInfo.mimeType.slice(0, 120),
            fileSizeBytes: Math.max(0, Math.round(report.fileInfo.fileSizeBytes)),
            lastModifiedIso: report.fileInfo.lastModifiedIso.slice(0, 64),
            sha256: report.fileInfo.sha256.toLowerCase(),
            ...(report.fileInfo.dimensions
              ? { dimensions: report.fileInfo.dimensions.slice(0, 64) }
              : {}),
            ...(typeof report.fileInfo.durationSeconds === 'number'
              ? { durationSeconds: Math.max(0, report.fileInfo.durationSeconds) }
              : {}),
            detectorOutput: report.detectorOutput.slice(0, 2000),
            confidenceNote: report.confidenceNote.slice(0, 2000),
            technicalObservations: report.technicalObservations
              .slice(0, 20)
              .map((s) => s.slice(0, 1000)),
            manipulationIndicators: report.manipulationIndicators
              .slice(0, 20)
              .map((s) => s.slice(0, 1000)),
            limitations: report.limitations.slice(0, 20).map((s) => s.slice(0, 1000)),
            nextSteps: report.nextSteps.slice(0, 20).map((s) => s.slice(0, 1000)),
            geminiExplanationStatus: report.geminiExplanationStatus.slice(0, 240),
            createdAt: serverTimestamp(),
          };
          void setDoc(doc(db, 'users', uid, 'reports', report.id), payload).catch((err) =>
            handleFirestoreError(err, OperationType.CREATE, path)
          );
        }
      },
      deleteReport: (id) => {
        setReports((prev) => prev.filter((item) => item.id !== id));
        const uid = auth.currentUser?.uid;
        if (uid) {
          const path = `users/${uid}/reports/${id}`;
          void deleteDoc(doc(db, 'users', uid, 'reports', id)).catch((err) =>
            handleFirestoreError(err, OperationType.DELETE, path)
          );
        }
      },
      addEvidence: (item) => {
        setEvidence((prev) => [item, ...prev]);

        const uid = auth.currentUser?.uid;
        if (uid) {
          const path = `users/${uid}/evidence/${item.id}`;
          const validSha =
            item.sha256 && /^[a-f0-9]{64}$/.test(item.sha256.toLowerCase())
              ? item.sha256.toLowerCase()
              : undefined;
          const payload: Record<string, unknown> = {
            id: item.id.slice(0, 128),
            ownerUid: uid,
            caseReference: item.caseReference.slice(0, 80),
            title: item.title.slice(0, 200),
            description: item.description.slice(0, 4000),
            incidentDate: item.incidentDate,
            ...(item.fileName ? { fileName: item.fileName.slice(0, 260) } : {}),
            ...(item.fileType ? { fileType: item.fileType.slice(0, 120) } : {}),
            ...(typeof item.fileSizeBytes === 'number'
              ? { fileSizeBytes: Math.max(0, Math.round(item.fileSizeBytes)) }
              : {}),
            ...(validSha ? { sha256: validSha } : {}),
            createdAt: serverTimestamp(),
          };
          void setDoc(doc(db, 'users', uid, 'evidence', item.id), payload).catch((err) =>
            handleFirestoreError(err, OperationType.CREATE, path)
          );
        }
      },
      deleteEvidence: (id) => {
        setEvidence((prev) => prev.filter((item) => item.id !== id));
        const uid = auth.currentUser?.uid;
        if (uid) {
          const path = `users/${uid}/evidence/${id}`;
          void deleteDoc(doc(db, 'users', uid, 'evidence', id)).catch((err) =>
            handleFirestoreError(err, OperationType.DELETE, path)
          );
        }
      },
      addIncident: (record) => {
        setIncidents((prev) => [record, ...prev]);

        const uid = auth.currentUser?.uid;
        if (uid) {
          const path = `users/${uid}/incidents/${record.id}`;
          const payload = {
            id: record.id.slice(0, 128),
            ownerUid: uid,
            caseReference: record.caseReference.slice(0, 80),
            incidentDate: record.incidentDate,
            platform: record.platform.slice(0, 120),
            description: record.description.slice(0, 4000),
            urls: record.urls.slice(0, 20).map((u) => u.slice(0, 1000)),
            evidenceReference: record.evidenceReference.slice(0, 120),
            additionalNotes: record.additionalNotes.slice(0, 2000),
            createdAt: serverTimestamp(),
          };
          void setDoc(doc(db, 'users', uid, 'incidents', record.id), payload).catch((err) =>
            handleFirestoreError(err, OperationType.CREATE, path)
          );
        }
      },
      deleteIncident: (id) => {
        setIncidents((prev) => prev.filter((item) => item.id !== id));
        const uid = auth.currentUser?.uid;
        if (uid) {
          const path = `users/${uid}/incidents/${id}`;
          void deleteDoc(doc(db, 'users', uid, 'incidents', id)).catch((err) =>
            handleFirestoreError(err, OperationType.DELETE, path)
          );
        }
      },
      addInvestigation: (investigation) => {
        setInvestigations((prev) => [investigation, ...prev]);

        const uid = auth.currentUser?.uid;
        if (uid) {
          const path = `users/${uid}/investigations/${investigation.id}`;
          const validSha = (s: string) =>
            /^[a-f0-9]{64}$/.test(s.toLowerCase()) ? s.toLowerCase() : '0'.repeat(64);
          const clampList = (arr: string[], max = 12) =>
            arr.slice(0, max).map((s) => s.slice(0, 1000));

          const payload: Record<string, unknown> = {
            id: investigation.id.slice(0, 128),
            ownerUid: uid,
            title: investigation.title.slice(0, 240),
            originalFileName: investigation.originalFileName.slice(0, 260),
            originalSha256: validSha(investigation.originalSha256),
            suspiciousFileName: investigation.suspiciousFileName.slice(0, 260),
            suspiciousSha256: validSha(investigation.suspiciousSha256),
            exactBinaryMatch: Boolean(investigation.exactBinaryMatch),
            faceStatus: investigation.faceSimilarity.status,
            faceDisplayLabel: investigation.faceSimilarity.displayLabel.slice(0, 120),
            faceProvider: investigation.faceSimilarity.provider.slice(0, 120),
            ...(typeof investigation.faceSimilarity.similarityScore === 'number'
              ? {
                  faceSimilarityScore: Math.max(
                    0,
                    Math.min(100, investigation.faceSimilarity.similarityScore)
                  ),
                }
              : {}),
            faceSummary: (investigation.faceSimilarity.summary || 'Face assessment recorded.').slice(
              0,
              1200
            ),
            aiStatus: investigation.aiGeneration.status,
            aiDisplayLabel: investigation.aiGeneration.displayLabel.slice(0, 120),
            aiProvider: investigation.aiGeneration.provider.slice(0, 120),
            ...(typeof investigation.aiGeneration.aiGeneratedScorePercent === 'number'
              ? {
                  aiGeneratedScorePercent: Math.max(
                    0,
                    Math.min(100, investigation.aiGeneration.aiGeneratedScorePercent)
                  ),
                }
              : {}),
            ...(typeof investigation.manipulation.deepfakeScorePercent === 'number'
              ? {
                  deepfakeScorePercent: Math.max(
                    0,
                    Math.min(100, investigation.manipulation.deepfakeScorePercent)
                  ),
                }
              : {}),
            aiSummary: (investigation.aiGeneration.summary || 'AI detection check recorded.').slice(
              0,
              1200
            ),
            pixelMeanDiffPercent: Math.max(
              0,
              Math.min(100, investigation.pixelComparison.meanRgbDifferencePercent)
            ),
            pixelChangedRegionPercent: Math.max(
              0,
              Math.min(100, investigation.pixelComparison.changedRegionRatioPercent)
            ),
            highlightedRegionsCount: Math.max(
              0,
              Math.round(investigation.evidenceRegions.regions.length)
            ),
            elaMeanResidual: Math.max(0, investigation.manipulation.elaMeanResidual),
            metadataAnomalyCount: Math.max(
              0,
              Math.round(investigation.metadataFindings.anomalyCount)
            ),
            c2paDetected: Boolean(investigation.metadataFindings.c2paDetected),
            visualNotes: clampList(investigation.faceSimilarity.visualNotes),
            aiIndicators: clampList(investigation.aiGeneration.qualitativeIndicators),
            manipulationIndicators: clampList(investigation.manipulation.qualitativeIndicators),
            metadataFindings: clampList(investigation.metadataFindings.findingsSummary, 16),
            highlightedRegionsSummary: clampList(investigation.evidenceRegions.regionsSummary),
            overallSummary: (
              investigation.overallSummary || 'Investigation report recorded.'
            ).slice(0, 2000),
            limitations: clampList(investigation.limitations),
            nextSteps: clampList(investigation.nextSteps),
            createdAt: serverTimestamp(),
          };
          void setDoc(doc(db, 'users', uid, 'investigations', investigation.id), payload).catch(
            (err) => handleFirestoreError(err, OperationType.CREATE, path)
          );
        }
      },
      deleteInvestigation: (id) => {
        setInvestigations((prev) => prev.filter((item) => item.id !== id));
        const uid = auth.currentUser?.uid;
        if (uid) {
          const path = `users/${uid}/investigations/${id}`;
          void deleteDoc(doc(db, 'users', uid, 'investigations', id)).catch((err) =>
            handleFirestoreError(err, OperationType.DELETE, path)
          );
        }
      },
      updateProfile: (patch) => {
        setProfile((prev) => {
          const next = { ...prev, ...patch };
          const uid = auth.currentUser?.uid;
          if (uid) {
            const path = `users/${uid}`;
            void updateDoc(doc(db, 'users', uid), {
              displayName: next.displayName.slice(0, 120),
              region: next.region.slice(0, 100),
              preferredLanguage: next.preferredLanguage === 'Hindi' ? 'Hindi' : 'English',
              updatedAt: serverTimestamp(),
            }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, path));
          }
          return next;
        });
      },
      updateSettings: (patch) => {
        setSettings((prev) => {
          const next = { ...prev, ...patch };
          const uid = auth.currentUser?.uid;
          if (uid) {
            const path = `users/${uid}`;
            void updateDoc(doc(db, 'users', uid), {
              autoClearPreviewsOnExit: next.autoClearPreviewsOnExit,
              consentBeforeServerUpload: next.consentBeforeServerUpload,
              includeUncertaintyDisclaimerInExports: next.includeUncertaintyDisclaimerInExports,
              updatedAt: serverTimestamp(),
            }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, path));
          }
          return next;
        });
      },
      clearAllLocalData: async () => {
        const uid = auth.currentUser?.uid;
        if (uid) {
          const subcollections = ['reports', 'evidence', 'incidents', 'investigations'] as const;
          for (const sub of subcollections) {
            const colPath = `users/${uid}/${sub}`;
            const snap = await getDocs(
              query(collection(db, colPath), where('ownerUid', '==', uid), limit(50))
            ).catch((err) => handleFirestoreError(err, OperationType.LIST, colPath));

            if (!snap.empty) {
              const batch = writeBatch(db);
              snap.docs.forEach((d) => batch.delete(d.ref));
              await batch
                .commit()
                .catch((err) => handleFirestoreError(err, OperationType.DELETE, colPath));
            }
          }
        }

        setReports([]);
        setEvidence([]);
        setIncidents([]);
        setInvestigations([]);
        setProfile(DEFAULT_PROFILE);
        setSettings(DEFAULT_SETTINGS);
        Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
        if (auth.currentUser) {
          await firebaseSignOut(auth);
        }
        setFirebaseUser(null);
        setIsStage1SessionActive(false);
      },
    }),
    [
      authReady,
      firebaseUser,
      isStage1SessionActive,
      profile,
      settings,
      reports,
      evidence,
      incidents,
      investigations,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
