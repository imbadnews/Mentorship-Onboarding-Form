import { MotionConfig } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmationView } from './components/ConfirmationView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { LandingView } from './components/LandingView';
import { MentorFormView } from './components/MentorFormView';
import { Navbar } from './components/Navbar';
import { WorkspaceSyncView } from './components/WorkspaceSyncView';
import {
  DRAFT_STORAGE_KEY,
  FORM_SECTIONS,
  INITIAL_FORM_DATA,
  PREVIEW_MODE_SKIP_REQUIRED,
} from './constants/formOptions';
import { sendToAutoSyncWebhook } from './lib/autoSync';
import { submitMentorApplication, testConnection } from './lib/firebase';
import type { AppView, CvAttachmentDraft, MentorFormData } from './types/mentor';
import { sanitizeFormDataForFirestore } from './utils/validation';

interface StoredDraft {
  formData: MentorFormData;
  currentStep: number;
  savedAtIso: string;
}

function loadDraftFromStorage(): StoredDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    if (!parsed.formData || typeof parsed.currentStep !== 'number') return null;
    return {
      formData: {
        ...INITIAL_FORM_DATA,
        ...parsed.formData,
        // Never persist stale attachment flag without actual PDF bytes in memory
        hasCvAttachment: false,
      },
      currentStep: Math.min(Math.max(0, parsed.currentStep), FORM_SECTIONS.length - 1),
      savedAtIso: parsed.savedAtIso || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function isMeaningfulDraft(data: MentorFormData): boolean {
  return Boolean(
    data.fullName.trim() ||
      data.email.trim() ||
      data.bio.trim() ||
      data.expertiseAreas.length > 0 ||
      data.sessionTypes.length > 0,
  );
}

export default function App() {
  const initialDraft = typeof window !== 'undefined' ? loadDraftFromStorage() : null;

  const [activeView, setActiveView] = useState<AppView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('sync') === '1') {
        return 'sync';
      }
      if (params.get('autostart') === '1' || params.get('view') === 'form') {
        return 'form';
      }
    }
    return 'landing';
  });

  const [formData, setFormData] = useState<MentorFormData>(
    initialDraft?.formData ?? INITIAL_FORM_DATA,
  );
  const [currentStep, setCurrentStep] = useState<number>(initialDraft?.currentStep ?? 0);
  const [cvAttachment, setCvAttachment] = useState<CvAttachmentDraft | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(
    initialDraft
      ? new Intl.DateTimeFormat('en-IN', { timeStyle: 'short' }).format(
          new Date(initialDraft.savedAtIso),
        )
      : null,
  );

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    referenceCode: string;
    submittedAtIso: string;
    data: MentorFormData;
  } | null>(null);

  useEffect(() => {
    void testConnection();
  }, []);

  // Save draft smoothly to localStorage whenever form data or step changes (debounced)
  useEffect(() => {
    if (activeView === 'confirmation') return;
    if (!isMeaningfulDraft(formData) && currentStep === 0) return;

    const timer = window.setTimeout(() => {
      try {
        const now = new Date();
        const payload: StoredDraft = {
          formData: {
            ...formData,
            // Avoid blowing localStorage quota with portrait data URLs > 100 KB
            photoThumbnailDataUrl:
              formData.photoThumbnailDataUrl.length < 110000
                ? formData.photoThumbnailDataUrl
                : '',
          },
          currentStep,
          savedAtIso: now.toISOString(),
        };
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
        setLastSavedAt(
          new Intl.DateTimeFormat('en-IN', { timeStyle: 'short' }).format(now),
        );
      } catch {
        // Storage full or disabled; form stays in React state cleanly
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [formData, currentStep, activeView]);

  const handleNavigate = useCallback((view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'landing' && sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleUpdateField = useCallback(
    <K extends keyof MentorFormData>(field: K, value: MentorFormData[K]) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      if (submitError) setSubmitError(null);
    },
    [submitError],
  );

  const handleResetDraft = useCallback(() => {
    setFormData(INITIAL_FORM_DATA);
    setCurrentStep(0);
    setCvAttachment(null);
    setLastSavedAt(null);
    setSubmitError(null);
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const handleSubmit = useCallback(async () => {
    if (PREVIEW_MODE_SKIP_REQUIRED) {
      setReceipt({
        referenceCode: 'LL-2026-REVIEW',
        submittedAtIso: new Date().toISOString(),
        data: {
          ...formData,
          fullName: formData.fullName.trim() || 'Preview Reviewer',
          designation: formData.designation.trim() || 'Sample Designation',
          organisation: formData.organisation.trim() || 'Sample Organisation',
          email: formData.email.trim() || 'preview@legallylit.example',
        },
      });
      setActiveView('confirmation');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const sanitized = sanitizeFormDataForFirestore({
        ...formData,
        hasCvAttachment: Boolean(cvAttachment),
      });
      const result = await submitMentorApplication(formData, cvAttachment);
      // Fire-and-forget automatic upload to Google Drive & Sheets when webhook is configured.
      // Firestore remains the primary source of truth so a slow webhook never blocks the receipt.
      void sendToAutoSyncWebhook(
        {
          ...sanitized,
          id: result.id,
          referenceCode: result.referenceCode,
          status: 'pending',
          adminNotes: '',
          submittedAtIso: result.submittedAtIso,
          updatedAtIso: result.submittedAtIso,
        },
        cvAttachment,
      );
      setReceipt({
        referenceCode: result.referenceCode,
        submittedAtIso: result.submittedAtIso,
        data: sanitized,
      });
      setActiveView('confirmation');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
    } catch (error) {
      let friendly =
        'Unable to submit your application right now. Please check your internet connection and try again — your answers are saved.';
      if (error instanceof Error) {
        if (error.message.includes('Quota exceeded')) {
          friendly =
            'Daily free database quota has been reached. Please try again tomorrow after reset or contact the Legally Lit team.';
        } else if (error.message.includes('Missing or insufficient permissions')) {
          friendly =
            'One of the submitted fields did not pass security validation. Please review your required details (email, bio length, declarations) and try again.';
        }
      }
      setSubmitError(friendly);
    } finally {
      setSubmitting(false);
    }
  }, [formData, cvAttachment]);

  const hasSavedDraft = isMeaningfulDraft(formData) && activeView !== 'confirmation';

  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <div className="min-h-screen flex flex-col bg-white text-[#0A0A0C]">
          <Navbar
            activeView={activeView}
            onNavigate={handleNavigate}
            hasSavedDraft={hasSavedDraft}
          />

          {activeView === 'landing' && (
            <LandingView
              hasSavedDraft={hasSavedDraft}
              savedSectionLabel={FORM_SECTIONS[currentStep]?.shortTitle}
              onStartForm={() => handleNavigate('form')}
            />
          )}

          {activeView === 'form' && (
            <MentorFormView
              formData={formData}
              currentStep={currentStep}
              cvAttachment={cvAttachment}
              lastSavedAt={lastSavedAt}
              submitting={submitting}
              submitError={submitError}
              onUpdateField={handleUpdateField}
              onCvAttachmentChange={setCvAttachment}
              onStepChange={setCurrentStep}
              onResetDraft={handleResetDraft}
              onSubmit={handleSubmit}
            />
          )}

          {activeView === 'confirmation' && receipt && (
            <ConfirmationView
              referenceCode={receipt.referenceCode}
              submittedAtIso={receipt.submittedAtIso}
              submittedData={receipt.data}
              onBackHome={() => {
                handleResetDraft();
                handleNavigate('landing');
              }}
              onStartAnother={() => {
                handleResetDraft();
                handleNavigate('form');
              }}
            />
          )}

          {activeView === 'sync' && <WorkspaceSyncView />}

          <Footer onNavigate={handleNavigate} />
        </div>
      </MotionConfig>
    </ErrorBoundary>
  );
}
