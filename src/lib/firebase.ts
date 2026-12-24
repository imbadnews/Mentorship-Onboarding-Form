import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ADMIN_EMAIL, WORKSPACE_SCOPES } from '../constants/formOptions';
import type {
  ApplicationStatus,
  CvAttachmentDraft,
  MentorApplicationRecord,
  MentorFormData,
} from '../types/mentor';
import {
  generateApplicationId,
  generateReferenceCode,
  sanitizeFormDataForFirestore,
} from '../utils/validation';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app = initializeApp(firebaseConfig);
const firestoreDatabaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-37bba79e-0843-41c1-b14e-df542de1e826';
export const db = getFirestore(app, firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
for (const scope of WORKSPACE_SCOPES) {
  googleProvider.addScope(scope);
}
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Strict in-memory token cache (never stored in localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export { firebaseConfig };

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function initWorkspaceAuth(
  onAuthSuccess: (user: User, token: string) => void,
  onAuthFailure: () => void,
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure();
    }
  });
}

export async function signInWorkspaceWithGoogle(): Promise<{
  user: User;
  accessToken: string;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get Google Workspace access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getWorkspaceAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearWorkspaceAccessToken(): void {
  cachedAccessToken = null;
}

export async function signOutAdmin(): Promise<void> {
  await firebaseSignOut(auth);
  cachedAccessToken = null;
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    // Non-admins receive permission-denied on other docs; safely treat as false for own missing check
    if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, adminPath);
  }
}

export async function submitMentorApplication(
  rawFormData: MentorFormData,
  cvAttachment: CvAttachmentDraft | null,
): Promise<{ id: string; referenceCode: string; submittedAtIso: string }> {
  const applicationId = generateApplicationId();
  const referenceCode = generateReferenceCode(2026);
  const sanitized = sanitizeFormDataForFirestore({
    ...rawFormData,
    hasCvAttachment: Boolean(cvAttachment),
  });

  const parentPath = `mentorApplications/${applicationId}`;
  const batch = writeBatch(db);
  const appRef = doc(db, 'mentorApplications', applicationId);

  batch.set(appRef, {
    ...sanitized,
    referenceCode,
    status: 'pending' as ApplicationStatus,
    adminNotes: '',
    submittedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (cvAttachment) {
    const cvRef = doc(db, 'mentorApplications', applicationId, 'attachments', 'cv');
    batch.set(cvRef, {
      fileName: cvAttachment.fileName,
      mimeType: 'application/pdf',
      sizeBytes: cvAttachment.sizeBytes,
      dataUrl: cvAttachment.dataUrl,
      uploadedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return {
      id: applicationId,
      referenceCode,
      submittedAtIso: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, parentPath);
  }
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

export async function fetchMentorApplications(): Promise<MentorApplicationRecord[]> {
  const collectionPath = 'mentorApplications';
  try {
    const q = query(
      collection(db, collectionPath),
      orderBy('submittedAt', 'desc'),
      limit(100),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data() as Record<string, unknown>;
      return {
        ...(data as unknown as MentorFormData),
        id: docSnap.id,
        referenceCode: String(data.referenceCode ?? ''),
        status: (data.status as ApplicationStatus) || 'pending',
        adminNotes: String(data.adminNotes ?? ''),
        submittedAtIso: timestampToIso(data.submittedAt),
        updatedAtIso: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collectionPath);
  }
}

export async function fetchCvAttachment(applicationId: string): Promise<{
  fileName: string;
  dataUrl: string;
  sizeBytes: number;
} | null> {
  const path = `mentorApplications/${applicationId}/attachments/cv`;
  try {
    const snap = await getDoc(doc(db, 'mentorApplications', applicationId, 'attachments', 'cv'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      fileName: String(data.fileName ?? 'mentor-cv.pdf'),
      dataUrl: String(data.dataUrl ?? ''),
      sizeBytes: Number(data.sizeBytes ?? 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateApplicationReview(
  applicationId: string,
  status: ApplicationStatus,
  adminNotes: string,
): Promise<void> {
  const path = `mentorApplications/${applicationId}`;
  try {
    await updateDoc(doc(db, 'mentorApplications', applicationId), {
      status,
      adminNotes: adminNotes.slice(0, 3000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMentorApplication(
  applicationId: string,
  hasCvAttachment: boolean,
): Promise<void> {
  const path = `mentorApplications/${applicationId}`;
  try {
    if (hasCvAttachment) {
      await deleteDoc(doc(db, 'mentorApplications', applicationId, 'attachments', 'cv'));
    }
    await deleteDoc(doc(db, 'mentorApplications', applicationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
