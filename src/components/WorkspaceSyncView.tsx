import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  FolderOpen,
  Loader2,
  LogOut,
  RefreshCw,
  Sheet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  ADMIN_EMAIL,
  GOOGLE_DRIVE_FOLDER_NAME,
  GOOGLE_SHEET_NAME,
} from '../constants/formOptions';
import {
  checkIsAdminUser,
  clearWorkspaceAccessToken,
  fetchCvAttachment,
  fetchMentorApplications,
  initWorkspaceAuth,
  signInWorkspaceWithGoogle,
  signOutAdmin,
} from '../lib/firebase';
import {
  APPS_SCRIPT_SOURCE,
  isAutoSyncConfigured,
} from '../lib/autoSync';
import {
  appendRowsToSheet,
  buildSheetRow,
  fetchExistingReferenceCodes,
  safeDriveFileName,
  setupMentorshipWorkspace,
  uploadDataUrlToDrive,
  WorkspaceAuthError,
  type SheetSetupInfo,
} from '../lib/googleWorkspace';
import type { MentorApplicationRecord } from '../types/mentor';

export function WorkspaceSyncView() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);

  const [setupInfo, setSetupInfo] = useState<SheetSetupInfo | null>(null);
  const [settingUp, setSettingUp] = useState(false);
  const [records, setRecords] = useState<MentorApplicationRecord[]>([]);
  const [loadingRecords, setLoadingRecords] = useState(false);
  const [syncedCodes, setSyncedCodes] = useState<Set<string>>(new Set());

  const [confirmSyncOpen, setConfirmSyncOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [scriptCopied, setScriptCopied] = useState(false);

  const autoSyncActive = isAutoSyncConfigured();

  const handleCopyAppsScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SOURCE);
      setScriptCopied(true);
      window.setTimeout(() => setScriptCopied(false), 2500);
    } catch {
      setErrorMsg('Could not copy automatically. Please copy the script from google-apps-script/Code.gs in your repository.');
    }
  };

  useEffect(() => {
    const unsubscribe = initWorkspaceAuth(
      async (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        try {
          const allowed = await checkIsAdminUser(signedInUser);
          setIsOwner(allowed);
        } catch {
          setIsOwner(false);
        }
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setIsOwner(false);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      },
    );
    return unsubscribe;
  }, []);

  const handleAuthExpired = useCallback(() => {
    clearWorkspaceAccessToken();
    setToken(null);
    setNeedsAuth(true);
    setAuthNotice('Your Google session expired. Please sign in again to continue syncing.');
  }, []);

  const loadWorkspaceAndData = useCallback(
    async (activeToken: string) => {
      setErrorMsg('');
      setLoadingRecords(true);
      try {
        const list = await fetchMentorApplications();
        setRecords(list);

        setSettingUp(true);
        const info = await setupMentorshipWorkspace(activeToken);
        setSetupInfo(info);
        const existing = await fetchExistingReferenceCodes(
          activeToken,
          info.spreadsheet.id,
          info.sheetTitle,
        );
        setSyncedCodes(existing);
      } catch (err) {
        if (err instanceof WorkspaceAuthError) {
          handleAuthExpired();
        } else {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Could not connect to Google Drive and Sheets.',
          );
        }
      } finally {
        setLoadingRecords(false);
        setSettingUp(false);
      }
    },
    [handleAuthExpired],
  );

  useEffect(() => {
    if (!needsAuth && isOwner && token) {
      void loadWorkspaceAndData(token);
    }
  }, [needsAuth, isOwner, token, loadWorkspaceAndData]);

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await signInWorkspaceWithGoogle();
      setUser(result.user);
      setToken(result.accessToken);
      const allowed = await checkIsAdminUser(result.user);
      setIsOwner(allowed);
      setNeedsAuth(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const pendingRecords = records.filter((r) => !syncedCodes.has(r.referenceCode));

  const executeSync = async () => {
    if (!token || !setupInfo || pendingRecords.length === 0) return;
    setConfirmSyncOpen(false);
    setSyncing(true);
    setErrorMsg('');
    setSyncStatus(`Preparing ${pendingRecords.length} mentor submission(s)…`);

    const rowsToAppend: string[][] = [];
    const newlySynced = new Set(syncedCodes);

    try {
      for (let i = 0; i < pendingRecords.length; i += 1) {
        const rec = pendingRecords[i];
        setSyncStatus(`Uploading files for ${rec.fullName} (${i + 1}/${pendingRecords.length})…`);

        let cvDriveLink = '';
        if (rec.hasCvAttachment) {
          const cv = await fetchCvAttachment(rec.id);
          if (cv?.dataUrl) {
            const uploadedCv = await uploadDataUrlToDrive(
              token,
              setupInfo.folder.id,
              safeDriveFileName(rec.referenceCode, rec.fullName, 'CV', 'pdf'),
              cv.dataUrl,
              'application/pdf',
            );
            cvDriveLink = uploadedCv.webViewLink;
          }
        }

        let photoDriveLink = '';
        if (rec.photoThumbnailDataUrl) {
          const uploadedPhoto = await uploadDataUrlToDrive(
            token,
            setupInfo.folder.id,
            safeDriveFileName(rec.referenceCode, rec.fullName, 'Photo', 'jpg'),
            rec.photoThumbnailDataUrl,
            'image/jpeg',
          );
          photoDriveLink = uploadedPhoto.webViewLink;
        }

        rowsToAppend.push(buildSheetRow(rec, cvDriveLink, photoDriveLink));
        newlySynced.add(rec.referenceCode);
      }

      setSyncStatus(`Appending ${rowsToAppend.length} row(s) to "${GOOGLE_SHEET_NAME}"…`);
      await appendRowsToSheet(
        token,
        setupInfo.spreadsheet.id,
        setupInfo.sheetTitle,
        rowsToAppend,
      );
      setSyncedCodes(newlySynced);
      setSyncStatus(`Successfully synced ${rowsToAppend.length} submission(s) to Google Sheets and Drive.`);
    } catch (err) {
      if (err instanceof WorkspaceAuthError) {
        handleAuthExpired();
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Sync failed before completing.',
        );
        setSyncStatus('');
      }
    } finally {
      setSyncing(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <main className="flex-1 bg-[#F9F8F6] flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" aria-label="Checking session" />
      </main>
    );
  }

  if (needsAuth || !isOwner) {
    return (
      <main className="flex-1 bg-[#F9F8F6] py-16 sm:py-24 px-5 sm:px-8">
        <div className="max-w-lg mx-auto bg-white border border-zinc-200 p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#AE0A09]">
              Owner Sync Utility
            </p>
            <h1 className="font-serif text-3xl font-semibold text-[#0A0A0C]">
              Connect Google Drive &amp; Sheets
            </h1>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Sign in to create your <strong>{GOOGLE_DRIVE_FOLDER_NAME}</strong> folder in Google Drive, initialize the <strong>{GOOGLE_SHEET_NAME}</strong> Google Sheet, and sync submitted mentor applications along with clickable PDF and photo links.
            </p>
          </div>

          {!needsAuth && user && !isOwner && (
            <div
              role="alert"
              className="p-4 bg-[#FEE2E2]/60 border border-[#AE0A09]/30 text-sm text-[#7B1417] space-y-1"
            >
              <p className="font-medium">Access restricted for {user.email}</p>
              <p className="text-xs">Please sign in with {ADMIN_EMAIL} to sync mentor records.</p>
            </div>
          )}

          {authNotice && (
            <p role="alert" className="text-xs font-medium text-[#AE0A09]">
              {authNotice}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {/* Official-style Sign in with Google button */}
            <button
              type="button"
              onClick={() => void handleSignIn()}
              disabled={isLoggingIn}
              className="inline-flex items-center gap-3 px-5 py-2.5 bg-white border border-[#747775] rounded-[4px] text-sm font-medium text-[#1F1F1F] hover:bg-[#F8FAFD] transition-colors cursor-pointer ll-focus disabled:opacity-60"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="w-4 h-4 shrink-0"
                aria-hidden="true"
              >
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              <span>{isLoggingIn ? 'Connecting…' : 'Sign in with Google'}</span>
            </button>

            {user && (
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="px-4 py-2.5 text-sm font-medium border border-zinc-300 text-zinc-700 hover:border-[#0A0A0C] cursor-pointer ll-focus"
              >
                Sign out
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 bg-[#F9F8F6] py-12 px-5 sm:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
          <div className="space-y-1">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#AE0A09]">
              Owner Sync Utility
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A0A0C]">
              Google Sheets &amp; Drive Sync
            </h1>
            <p className="text-xs text-zinc-500">Connected as {user?.email}</p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => token && void loadWorkspaceAndData(token)}
              disabled={loadingRecords || settingUp || syncing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-zinc-300 text-[#0A0A0C] hover:border-[#0A0A0C] cursor-pointer ll-focus disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRecords || settingUp ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-zinc-300 text-zinc-700 hover:border-[#0A0A0C] cursor-pointer ll-focus"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="flex items-start gap-2.5 p-4 bg-[#FEE2E2]/60 border border-[#AE0A09]/30 text-sm text-[#7B1417]">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {syncStatus && (
          <div className="flex items-center gap-2.5 p-4 bg-[#DCFCE7]/60 border border-[#16A34A]/30 text-sm text-[#14532D]">
            {syncing ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
            ) : (
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{syncStatus}</span>
          </div>
        )}

        {/* Connected Resources */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-zinc-200 p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
              <Sheet className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
              <span>Google Sheet</span>
            </div>
            <p className="font-serif text-2xl font-semibold text-[#0A0A0C]">
              {GOOGLE_SHEET_NAME}
            </p>
            {setupInfo?.spreadsheet ? (
              <a
                href={setupInfo.spreadsheet.webViewLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#AE0A09] hover:underline"
              >
                <span>Open spreadsheet</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ) : (
              <p className="text-xs text-zinc-400">
                {settingUp ? 'Preparing sheet…' : 'Will be created automatically'}
              </p>
            )}
          </div>

          <div className="bg-white border border-zinc-200 p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500">
              <FolderOpen className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
              <span>Google Drive Folder</span>
            </div>
            <p className="font-serif text-2xl font-semibold text-[#0A0A0C]">
              {GOOGLE_DRIVE_FOLDER_NAME}
            </p>
            {setupInfo?.folder ? (
              <a
                href={setupInfo.folder.webViewLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#AE0A09] hover:underline"
              >
                <span>Open Drive folder</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ) : (
              <p className="text-xs text-zinc-400">
                {settingUp ? 'Preparing folder…' : 'Will be created automatically'}
              </p>
            )}
          </div>
        </div>

        {/* Sync Summary & Action */}
        <div className="bg-white border border-zinc-200 p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-3 gap-4 pb-6 border-b border-zinc-200">
            <div>
              <p className="text-xs text-zinc-500">Total Saved</p>
              <p className="font-serif text-3xl font-semibold text-[#0A0A0C] tabular-nums mt-0.5">
                {records.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Already in Sheet</p>
              <p className="font-serif text-3xl font-semibold text-[#14532D] tabular-nums mt-0.5">
                {records.length - pendingRecords.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Pending Sync</p>
              <p className="font-serif text-3xl font-semibold text-[#AE0A09] tabular-nums mt-0.5">
                {pendingRecords.length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-zinc-600 max-w-lg leading-relaxed">
              {pendingRecords.length === 0
                ? 'All current mentor submissions are already synced to your Google Sheet.'
                : `Ready to upload attached PDFs and photos into "${GOOGLE_DRIVE_FOLDER_NAME}" and add ${pendingRecords.length} new row(s) with clickable Drive links to "${GOOGLE_SHEET_NAME}".`}
            </p>

            <button
              type="button"
              onClick={() => setConfirmSyncOpen(true)}
              disabled={pendingRecords.length === 0 || !setupInfo || syncing}
              className="px-6 py-3 text-sm font-medium bg-[#0A0A0C] text-white hover:bg-[#AE0A09] transition-colors cursor-pointer ll-focus disabled:opacity-40 whitespace-nowrap"
            >
              {syncing ? 'Syncing…' : `Sync ${pendingRecords.length} New Submission(s)`}
            </button>
          </div>
        </div>

        {/* Automatic Sync Setup */}
        <div className="bg-white border border-zinc-200 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#AE0A09]">
                Automatic Upload
              </p>
              <h2 className="font-serif text-2xl font-semibold text-[#0A0A0C]">
                {autoSyncActive
                  ? 'Automatic Google Sheets & Drive sync is active'
                  : 'Turn on automatic sync (one-time setup)'}
              </h2>
              <p className="text-sm text-zinc-600 max-w-xl leading-relaxed">
                {autoSyncActive
                  ? 'Every new mentor submission automatically uploads attached PDFs and photos into Google Drive and appends the row to your sheet—no manual sync required.'
                  : 'Add a 2-minute Google Apps Script inside your "mentorship details" Sheet so every future mentor submission uploads its CV, photo, and details automatically the moment they click Submit.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyAppsScript()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-white border border-zinc-300 text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors cursor-pointer ll-focus shrink-0"
            >
              {scriptCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                  <span>Script Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Apps Script</span>
                </>
              )}
            </button>
          </div>

          {!autoSyncActive && (
            <ol className="list-decimal list-inside space-y-2 text-sm text-zinc-600 border-t border-zinc-200 pt-4">
              <li>
                Open your <strong>{GOOGLE_SHEET_NAME}</strong> Google Sheet and go to{' '}
                <strong>Extensions → Apps Script</strong>.
              </li>
              <li>
                Paste the copied script, then click <strong>Deploy → New deployment → Web app</strong>{' '}
                (Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong>).
              </li>
              <li>
                Copy the <code>/exec</code> URL, add it in Vercel Environment Variables as{' '}
                <code>VITE_GOOGLE_APPS_SCRIPT_URL</code>, and redeploy once.
              </li>
            </ol>
          )}
        </div>
      </div>

      {/* Explicit Confirmation Dialog before mutating Google Sheet & Drive */}
      {confirmSyncOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Google Drive and Sheets sync"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
        >
          <div className="bg-white border border-zinc-200 max-w-md w-full p-6 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#0A0A0C]">
              Sync to Google Sheets &amp; Drive?
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              This will upload attached CV PDFs and headshots for <strong>{pendingRecords.length}</strong> mentor submission(s) into your <strong>{GOOGLE_DRIVE_FOLDER_NAME}</strong> folder and append their details and file links as new rows in <strong>{GOOGLE_SHEET_NAME}</strong>.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSyncOpen(false)}
                className="px-4 py-2 text-sm font-medium border border-zinc-300 text-zinc-700 hover:border-[#0A0A0C] cursor-pointer ll-focus"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void executeSync()}
                className="px-5 py-2 text-sm font-medium bg-[#AE0A09] text-white hover:bg-[#7B1417] cursor-pointer ll-focus"
              >
                Confirm Sync
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
