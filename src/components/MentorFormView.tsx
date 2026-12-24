import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AVAILABILITY_UPDATE_FREQS,
  BOOKING_NOTICES,
  BUFFER_PERIODS,
  DAYS_OF_WEEK,
  DECLARATIONS,
  DISPLAY_CONSENTS,
  EXPERTISE_AREAS,
  FEES_NEGOTIABLE_OPTIONS,
  FIELD_LIMITS,
  FORM_SECTIONS,
  GST_OPTIONS,
  MAX_SESSIONS_PER_DAY,
  MEETING_MODES,
  MENTEE_CATEGORIES,
  MULTIPLE_SESSIONS_OPTIONS,
  NOTIFICATION_CHANNELS,
  PREVIEW_MODE_SKIP_REQUIRED,
  PROMO_CONSENT_OPTIONS,
  RESCHEDULE_NOTICES,
  SCHEDULE_PREFERENCES,
  SESSION_DURATIONS,
  SESSION_FORMATS,
  SESSION_TYPES,
  SESSIONS_PER_WEEK,
  SHARE_RESOURCES_OPTIONS,
  TIME_SLOTS,
  TIME_ZONE_OPTIONS,
  YES_NO,
  YES_NO_DISCUSSION,
} from '../constants/formOptions';
import type {
  CvAttachmentDraft,
  MentorFormData,
  ValidationErrors,
} from '../types/mentor';
import {
  countWords,
  formatExactTimingsTemplate,
  isSectionComplete,
  validateAllSections,
  validateSection,
} from '../utils/validation';
import { CvUploadField, PhotoUploadField } from './FileUploadField';
import {
  CheckboxGrid,
  FieldWrapper,
  RadioGroup,
  TextArea,
  TextInput,
} from './FormPrimitives';

interface MentorFormViewProps {
  formData: MentorFormData;
  currentStep: number;
  cvAttachment: CvAttachmentDraft | null;
  lastSavedAt: string | null;
  submitting: boolean;
  submitError: string | null;
  onUpdateField: <K extends keyof MentorFormData>(field: K, value: MentorFormData[K]) => void;
  onCvAttachmentChange: (attachment: CvAttachmentDraft | null) => void;
  onStepChange: (nextStep: number) => void;
  onResetDraft: () => void;
  onSubmit: () => Promise<void>;
}

const SLIDE_EASE = [0.22, 1, 0.36, 1] as const;

const slideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 40 : -40,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -40 : 40,
    opacity: 0,
  }),
};

export function MentorFormView({
  formData,
  currentStep,
  cvAttachment,
  lastSavedAt,
  submitting,
  submitError,
  onUpdateField,
  onCvAttachmentChange,
  onStepChange,
  onResetDraft,
  onSubmit,
}: MentorFormViewProps) {
  const [direction, setDirection] = useState(1);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [stepBannerError, setStepBannerError] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [incompleteSummary, setIncompleteSummary] = useState<number[]>([]);
  const topRef = useRef<HTMLDivElement | null>(null);
  const isFirstRender = useRef(true);

  const section = FORM_SECTIONS[currentStep];
  const progressFraction = (currentStep + 1) / FORM_SECTIONS.length;
  const bioWordCount = useMemo(() => countWords(formData.bio), [formData.bio]);

  const completedMap = useMemo(
    () => FORM_SECTIONS.map((s) => isSectionComplete(s.index, formData)),
    [formData],
  );

  // Clear field error inline when user edits that field
  const setField = <K extends keyof MentorFormData>(field: K, value: MentorFormData[K]) => {
    onUpdateField(field, value);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (stepBannerError) setStepBannerError(null);
  };

  const scrollToFormTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    scrollToFormTop();
  }, [currentStep]);

  const showValidationFailure = (validationErrors: ValidationErrors, message: string) => {
    setErrors(validationErrors);
    setStepBannerError(message);
    const firstKey = Object.keys(validationErrors)[0];
    scrollToFormTop();
    if (firstKey) {
      window.setTimeout(() => {
        const el = document.getElementById(firstKey);
        if (el && typeof el.focus === 'function') {
          el.focus({ preventScroll: true });
        }
      }, 280);
    }
  };

  const goToStep = (target: number, skipValidation = false) => {
    if (target < 0 || target >= FORM_SECTIONS.length || target === currentStep) return;

    // Require current section to be valid when advancing forward sequentially
    if (!PREVIEW_MODE_SKIP_REQUIRED && !skipValidation && target > currentStep) {
      const validationErrors = validateSection(currentStep, formData);
      if (Object.keys(validationErrors).length > 0) {
        showValidationFailure(
          validationErrors,
          `Please complete the ${Object.keys(validationErrors).length} required item${
            Object.keys(validationErrors).length === 1 ? '' : 's'
          } highlighted below before continuing.`,
        );
        return;
      }
    }

    setErrors({});
    setStepBannerError(null);
    setDirection(target > currentStep ? 1 : -1);
    onStepChange(target);
  };

  const handleNext = () => {
    goToStep(currentStep + 1, false);
  };

  const handlePrev = () => {
    goToStep(currentStep - 1, true);
  };

  const handleRailJump = (target: number) => {
    if (PREVIEW_MODE_SKIP_REQUIRED || target <= currentStep) {
      goToStep(target, true);
      return;
    }
    // Validate current section before jumping forward so user knows what is missing
    const validationErrors = validateSection(currentStep, formData);
    if (Object.keys(validationErrors).length > 0) {
      showValidationFailure(
        validationErrors,
        'Please complete the required fields in this section before moving ahead.',
      );
      return;
    }
    goToStep(target, true);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!PREVIEW_MODE_SKIP_REQUIRED) {
      const audit = validateAllSections(formData);
      if (!audit.isValid) {
        const invalidSections = Object.keys(audit.errorsBySection).map(Number);
        setIncompleteSummary(invalidSections);
        const currentErrors = audit.errorsBySection[currentStep] || {};
        if (Object.keys(currentErrors).length > 0) {
          showValidationFailure(
            currentErrors,
            'Please confirm all declarations and fix the highlighted items.',
          );
        } else if (audit.firstInvalidSection !== null) {
          const target = audit.firstInvalidSection;
          setDirection(target > currentStep ? 1 : -1);
          onStepChange(target);
          showValidationFailure(
            audit.errorsBySection[target] || {},
            `Please complete Section ${FORM_SECTIONS[target].numberLabel} (${FORM_SECTIONS[target].shortTitle}) before submitting.`,
          );
        }
        return;
      }
    }

    setIncompleteSummary([]);
    setErrors({});
    setStepBannerError(null);
    await onSubmit();
  };

  const toggleDeclaration = (text: string) => {
    const exists = formData.declarationChecks.includes(text);
    const next = exists
      ? formData.declarationChecks.filter((item) => item !== text)
      : [...formData.declarationChecks, text];
    setField('declarationChecks', next);
  };

  return (
    <main ref={topRef} className="flex-1 bg-[#F9F8F6] min-h-[calc(100vh-4rem)]">
      {/* Compact Sticky Progress Strip (well within 15% mobile height cap) */}
      <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-sm border-b border-zinc-200 no-print">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-11 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono font-medium text-[#AE0A09] tabular-nums shrink-0">
              {section.numberLabel} / 10
            </span>
            <span className="text-zinc-300" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-[#0A0A0C] truncate">{section.title}</span>
          </div>
          <div className="flex items-center gap-4 shrink-0 text-zinc-500">
            {lastSavedAt && (
              <span className="hidden sm:inline tabular-nums">Draft saved {lastSavedAt}</span>
            )}
            <span className="font-mono tabular-nums text-[#0A0A0C]">
              {Math.round(progressFraction * 100)}%
            </span>
          </div>
        </div>
        <div className="h-[3px] w-full bg-zinc-100 overflow-hidden">
          <motion.div
            className="h-full w-full flame-progress-bar"
            initial={false}
            animate={{ scaleX: progressFraction }}
            transition={{ duration: 0.35, ease: SLIDE_EASE }}
          />
        </div>
      </div>

      {/* Main 2-Column Editorial Form Layout */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Desktop Sticky Section Rail */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-32 space-y-6">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-zinc-500">
                Mentor Onboarding
              </p>
              <p className="font-serif text-xl font-semibold text-[#0A0A0C]">
                Application Sections
              </p>
            </div>

            <nav aria-label="Form sections" className="space-y-0.5">
              {FORM_SECTIONS.map((item) => {
                const isActive = item.index === currentStep;
                const isDone = completedMap[item.index] && !isActive;
                const hasIssue = incompleteSummary.includes(item.index);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleRailJump(item.index)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors duration-150 cursor-pointer ll-focus ${
                      isActive
                        ? 'bg-white text-[#0A0A0C] font-semibold border border-zinc-200'
                        : hasIssue
                          ? 'text-[#AE0A09] font-medium hover:bg-white/70'
                          : 'text-zinc-600 hover:text-[#0A0A0C] hover:bg-white/60'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono text-[11px] tabular-nums shrink-0 ${
                          isActive ? 'text-[#AE0A09]' : 'text-zinc-400'
                        }`}
                      >
                        {item.numberLabel}
                      </span>
                      <span className="truncate">{item.shortTitle}</span>
                    </span>
                    {isDone && (
                      <Check
                        className="w-3.5 h-3.5 text-[#16A34A] shrink-0"
                        aria-label="Completed"
                      />
                    )}
                    {hasIssue && !isActive && (
                      <AlertCircle
                        className="w-3.5 h-3.5 text-[#AE0A09] shrink-0"
                        aria-label="Needs attention"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-zinc-200 space-y-2.5">
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Your entries are saved automatically on this device as you move between steps.
              </p>
              {confirmClearOpen ? (
                <div className="flex items-center gap-2 text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDraft();
                      setConfirmClearOpen(false);
                      setErrors({});
                      setStepBannerError(null);
                      setIncompleteSummary([]);
                    }}
                    className="px-2.5 py-1 bg-[#AE0A09] text-white font-medium cursor-pointer ll-focus"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearOpen(false)}
                    className="px-2.5 py-1 text-zinc-600 hover:text-[#0A0A0C] cursor-pointer ll-focus"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-[#AE0A09] transition-colors cursor-pointer ll-focus"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Form Draft</span>
                </button>
              )}
            </div>
          </aside>

          {/* Form Surface with Directional Slide Transitions */}
          <div className="lg:col-span-9 min-w-0">
            <form
              onSubmit={(e) => void handleFinalSubmit(e)}
              noValidate
              className="bg-white border border-zinc-200 overflow-x-clip"
            >
              {/* Mobile Quick Step Indicator Dots / Dropdown */}
              <div className="lg:hidden px-5 pt-4 pb-3 border-b border-zinc-100 flex items-center justify-between gap-3">
                <label htmlFor="mobile-step-jump" className="text-xs text-zinc-500 shrink-0">
                  Jump to section
                </label>
                <select
                  id="mobile-step-jump"
                  value={currentStep}
                  onChange={(e) => handleRailJump(Number(e.target.value))}
                  className="text-xs font-medium text-[#0A0A0C] bg-[#F9F8F6] border border-zinc-200 px-2.5 py-1.5 min-w-0 max-w-[220px] truncate ll-focus"
                >
                  {FORM_SECTIONS.map((s) => (
                    <option key={s.id} value={s.index}>
                      {s.numberLabel}. {s.shortTitle}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-6 sm:p-10 lg:p-12">
                <AnimatePresence mode="wait" custom={direction} initial={false}>
                  <motion.div
                    key={section.id}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.28, ease: SLIDE_EASE }}
                    style={{ willChange: 'transform, opacity' }}
                    className="space-y-8"
                  >
                    {/* Section Header */}
                    <header className="pb-6 border-b border-zinc-200 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span className="font-mono text-[#AE0A09] font-medium">
                          Section {section.numberLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{section.questionRange}</span>
                      </div>
                      <h1 className="font-serif text-3xl sm:text-[34px] font-semibold text-[#0A0A0C] leading-tight">
                        {section.title}
                      </h1>
                      <p className="text-sm text-zinc-600 leading-relaxed max-w-2xl">
                        {section.subtitle}
                      </p>
                      {PREVIEW_MODE_SKIP_REQUIRED && (
                        <p className="text-xs text-[#7B1417] bg-[#F9F8F6] border border-zinc-200 px-3.5 py-2.5 leading-relaxed">
                          Review mode is active — mandatory field checks are temporarily paused so you can click through all 10 pages without uploading any data.
                        </p>
                      )}
                    </header>

                    {/* Validation Banner */}
                    {stepBannerError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 p-4 bg-[#FEE2E2]/60 border border-[#AE0A09]/30 text-sm text-[#7B1417]"
                      >
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{stepBannerError}</span>
                      </div>
                    )}

                    {/* Submission Network Error */}
                    {submitError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 p-4 bg-[#FEE2E2]/70 border border-[#AE0A09]/40 text-sm text-[#7B1417]"
                      >
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{submitError}</span>
                      </div>
                    )}

                    {/* SECTION 1: PERSONAL & PROFESSIONAL DETAILS */}
                    {currentStep === 0 && (
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <FieldWrapper
                            number="1"
                            label="Full Name"
                            required
                            htmlFor="fullName"
                            error={errors.fullName}
                          >
                            <TextInput
                              id="fullName"
                              value={formData.fullName}
                              maxLength={FIELD_LIMITS.fullName}
                              hasError={Boolean(errors.fullName)}
                              onChange={(e) => setField('fullName', e.target.value)}
                              placeholder="Adv. Priya Nair"
                              autoComplete="name"
                            />
                          </FieldWrapper>

                          <FieldWrapper
                            number="2"
                            label="Professional Email Address"
                            required
                            htmlFor="email"
                            error={errors.email}
                          >
                            <TextInput
                              id="email"
                              type="email"
                              value={formData.email}
                              maxLength={FIELD_LIMITS.email}
                              hasError={Boolean(errors.email)}
                              onChange={(e) => setField('email', e.target.value)}
                              placeholder="priya.nair@lawfirm.com"
                              autoComplete="email"
                            />
                          </FieldWrapper>

                          <FieldWrapper
                            number="3"
                            label="Contact Number (WhatsApp)"
                            required
                            htmlFor="whatsapp"
                            helper="Include country code (e.g. +91 98765 43210)"
                            error={errors.whatsapp}
                          >
                            <TextInput
                              id="whatsapp"
                              type="tel"
                              value={formData.whatsapp}
                              maxLength={FIELD_LIMITS.whatsapp}
                              hasError={Boolean(errors.whatsapp)}
                              onChange={(e) => setField('whatsapp', e.target.value)}
                              placeholder="+91 98765 43210"
                              autoComplete="tel"
                            />
                          </FieldWrapper>

                          <FieldWrapper
                            number="4"
                            label="Current Designation"
                            required
                            htmlFor="designation"
                            error={errors.designation}
                          >
                            <TextInput
                              id="designation"
                              value={formData.designation}
                              maxLength={FIELD_LIMITS.designation}
                              hasError={Boolean(errors.designation)}
                              onChange={(e) => setField('designation', e.target.value)}
                              placeholder="Senior Associate / Partner / In-house Counsel"
                            />
                          </FieldWrapper>

                          <FieldWrapper
                            number="5"
                            label="Current Organisation / Law Firm / Company"
                            required
                            htmlFor="organisation"
                            error={errors.organisation}
                          >
                            <TextInput
                              id="organisation"
                              value={formData.organisation}
                              maxLength={FIELD_LIMITS.organisation}
                              hasError={Boolean(errors.organisation)}
                              onChange={(e) => setField('organisation', e.target.value)}
                              placeholder="e.g. Khaitan & Co, Chambers of…, TechCorp"
                            />
                          </FieldWrapper>

                          <FieldWrapper
                            number="6"
                            label="Location (City and Country)"
                            required
                            htmlFor="location"
                            error={errors.location}
                          >
                            <TextInput
                              id="location"
                              value={formData.location}
                              maxLength={FIELD_LIMITS.location}
                              hasError={Boolean(errors.location)}
                              onChange={(e) => setField('location', e.target.value)}
                              placeholder="Mumbai, India"
                            />
                          </FieldWrapper>

                          <FieldWrapper
                            number="7"
                            label="LinkedIn Profile URL"
                            htmlFor="linkedinUrl"
                            error={errors.linkedinUrl}
                          >
                            <TextInput
                              id="linkedinUrl"
                              type="url"
                              value={formData.linkedinUrl}
                              maxLength={FIELD_LIMITS.linkedinUrl}
                              hasError={Boolean(errors.linkedinUrl)}
                              onChange={(e) => setField('linkedinUrl', e.target.value)}
                              placeholder="https://linkedin.com/in/yourprofile"
                            />
                          </FieldWrapper>

                          <FieldWrapper
                            number="8"
                            label="Total Years of Professional Experience"
                            required
                            htmlFor="yearsExperience"
                            error={errors.yearsExperience}
                          >
                            <TextInput
                              id="yearsExperience"
                              value={formData.yearsExperience}
                              maxLength={FIELD_LIMITS.yearsExperience}
                              hasError={Boolean(errors.yearsExperience)}
                              onChange={(e) => setField('yearsExperience', e.target.value)}
                              placeholder="e.g. 6 years"
                            />
                          </FieldWrapper>
                        </div>

                        <FieldWrapper
                          number="9"
                          label="Educational Qualifications"
                          required
                          htmlFor="education"
                          helper="Degrees, universities, and graduation years (e.g. B.A. LL.B. (Hons.), NLSIU; LL.M., Cambridge)"
                          error={errors.education}
                        >
                          <TextArea
                            id="education"
                            rows={2}
                            value={formData.education}
                            maxLength={FIELD_LIMITS.education}
                            hasError={Boolean(errors.education)}
                            onChange={(e) => setField('education', e.target.value)}
                            placeholder="List your law degree(s), institution(s), and any specialised diplomas"
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="10"
                          label="Previous Organisations / Law Firms (if applicable)"
                          htmlFor="previousOrganisations"
                        >
                          <TextArea
                            id="previousOrganisations"
                            rows={2}
                            value={formData.previousOrganisations}
                            maxLength={FIELD_LIMITS.previousOrganisations}
                            onChange={(e) => setField('previousOrganisations', e.target.value)}
                            placeholder="e.g. Trilegal (2019–2022), Chambers of Senior Advocate…"
                          />
                        </FieldWrapper>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <FieldWrapper
                            number="11"
                            label="Bar Council Enrolment Details (if applicable)"
                            htmlFor="barCouncilDetails"
                          >
                            <TextInput
                              id="barCouncilDetails"
                              value={formData.barCouncilDetails}
                              maxLength={FIELD_LIMITS.barCouncilDetails}
                              onChange={(e) => setField('barCouncilDetails', e.target.value)}
                              placeholder="e.g. Bar Council of Delhi, D/1234/2018"
                            />
                          </FieldWrapper>

                          <FieldWrapper
                            number="12"
                            label="Languages comfortable conducting mentorship sessions"
                            required
                            htmlFor="languages"
                            error={errors.languages}
                          >
                            <TextInput
                              id="languages"
                              value={formData.languages}
                              maxLength={FIELD_LIMITS.languages}
                              hasError={Boolean(errors.languages)}
                              onChange={(e) => setField('languages', e.target.value)}
                              placeholder="e.g. English, Hindi"
                            />
                          </FieldWrapper>
                        </div>

                        <FieldWrapper
                          number="13"
                          label="Upload your updated CV / Professional Profile (PDF)"
                          error={errors.cvLink}
                        >
                          <CvUploadField
                            fileName={formData.cvFileName}
                            cvLink={formData.cvLink}
                            attachment={cvAttachment}
                            error={errors.cvLink}
                            onChange={({ fileName, cvLink, attachment }) => {
                              setField('cvFileName', fileName);
                              setField('cvLink', cvLink);
                              setField('hasCvAttachment', Boolean(attachment));
                              onCvAttachmentChange(attachment);
                            }}
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="14"
                          label="Upload your professional photograph (high-resolution)"
                          error={errors.photoLink}
                        >
                          <PhotoUploadField
                            fileName={formData.photoFileName}
                            photoLink={formData.photoLink}
                            thumbnailDataUrl={formData.photoThumbnailDataUrl}
                            error={errors.photoLink}
                            onChange={({ fileName, photoLink, thumbnailDataUrl }) => {
                              setField('photoFileName', fileName);
                              setField('photoLink', photoLink);
                              setField('photoThumbnailDataUrl', thumbnailDataUrl);
                            }}
                          />
                        </FieldWrapper>
                      </div>
                    )}

                    {/* SECTION 2: PROFESSIONAL PROFILE & EXPERTISE */}
                    {currentStep === 1 && (
                      <div className="space-y-7">
                        <FieldWrapper
                          number="15"
                          label="Write a short professional bio (100–150 words) for your profile on the Legally Lit website."
                          required
                          htmlFor="bio"
                          error={errors.bio}
                        >
                          <TextArea
                            id="bio"
                            rows={5}
                            value={formData.bio}
                            maxLength={FIELD_LIMITS.bio}
                            hasError={Boolean(errors.bio)}
                            onChange={(e) => setField('bio', e.target.value)}
                            placeholder="Share a concise third-person bio covering your practice focus, notable matters, education, and how you help mentees grow."
                          />
                          <div className="flex items-center justify-between text-xs pt-1">
                            <span
                              className={`tabular-nums ${
                                bioWordCount >= 100 && bioWordCount <= 150
                                  ? 'text-[#14532D] font-medium'
                                  : 'text-zinc-500'
                              }`}
                            >
                              {bioWordCount} words {bioWordCount >= 100 && bioWordCount <= 150 ? '· Ideal length' : '· Target 100–150 words'}
                            </span>
                            <span className="text-zinc-400 tabular-nums">
                              {formData.bio.length} / {FIELD_LIMITS.bio}
                            </span>
                          </div>
                        </FieldWrapper>

                        <FieldWrapper
                          number="16"
                          label="Select your areas of expertise"
                          required
                          helper="Select all that apply."
                          error={errors.expertiseAreas}
                        >
                          <CheckboxGrid
                            name="expertiseAreas"
                            options={EXPERTISE_AREAS}
                            selected={formData.expertiseAreas}
                            onChange={(next) => setField('expertiseAreas', next)}
                            hasError={Boolean(errors.expertiseAreas)}
                          />
                          {formData.expertiseAreas.includes('Other (Please specify)') && (
                            <div className="pt-2">
                              <TextInput
                                id="expertiseOther"
                                value={formData.expertiseOther}
                                maxLength={FIELD_LIMITS.expertiseOther}
                                hasError={Boolean(errors.expertiseOther)}
                                onChange={(e) => setField('expertiseOther', e.target.value)}
                                placeholder="Please specify other area(s) of expertise"
                                aria-label="Specify other areas of expertise"
                              />
                              {errors.expertiseOther && (
                                <p role="alert" className="text-xs font-medium text-[#AE0A09] mt-1">
                                  {errors.expertiseOther}
                                </p>
                              )}
                            </div>
                          )}
                        </FieldWrapper>

                        <FieldWrapper
                          number="17"
                          label="Please mention the specific subjects, topics or professional skills you can mentor students on."
                          htmlFor="specificSubjects"
                        >
                          <TextArea
                            id="specificSubjects"
                            rows={3}
                            value={formData.specificSubjects}
                            maxLength={FIELD_LIMITS.specificSubjects}
                            onChange={(e) => setField('specificSubjects', e.target.value)}
                            placeholder="e.g. Redlining SaaS agreements, due diligence checklists, cross-examination prep, statutory interpretation…"
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="18"
                          label="What are your key professional achievements, publications, certifications or notable experiences that you would like highlighted on your profile?"
                          htmlFor="achievements"
                        >
                          <TextArea
                            id="achievements"
                            rows={3}
                            value={formData.achievements}
                            maxLength={FIELD_LIMITS.achievements}
                            onChange={(e) => setField('achievements', e.target.value)}
                            placeholder="Rankings, published papers, moot victories, speaking engagements, CIPP/E, etc."
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="19"
                          label="Are there any particular organisations, industries or practice areas in which you have specialised experience?"
                          htmlFor="specialisedIndustries"
                        >
                          <TextArea
                            id="specialisedIndustries"
                            rows={2}
                            value={formData.specialisedIndustries}
                            maxLength={FIELD_LIMITS.specialisedIndustries}
                            onChange={(e) => setField('specialisedIndustries', e.target.value)}
                            placeholder="e.g. Fintech, SaaS & AI startups, infrastructure arbitration, pharmaceutical patents…"
                          />
                        </FieldWrapper>
                      </div>
                    )}

                    {/* SECTION 3: MENTORSHIP SERVICES */}
                    {currentStep === 2 && (
                      <div className="space-y-7">
                        <FieldWrapper
                          number="20"
                          label="What types of one-on-one mentorship sessions would you be comfortable offering?"
                          required
                          helper="Select all that apply."
                          error={errors.sessionTypes}
                        >
                          <CheckboxGrid
                            name="sessionTypes"
                            options={SESSION_TYPES}
                            selected={formData.sessionTypes}
                            onChange={(next) => setField('sessionTypes', next)}
                            hasError={Boolean(errors.sessionTypes)}
                          />
                          {formData.sessionTypes.includes('Other (Please specify)') && (
                            <div className="pt-2">
                              <TextInput
                                id="sessionTypesOther"
                                value={formData.sessionTypesOther}
                                maxLength={FIELD_LIMITS.sessionTypesOther}
                                hasError={Boolean(errors.sessionTypesOther)}
                                onChange={(e) => setField('sessionTypesOther', e.target.value)}
                                placeholder="Please specify other session type(s)"
                                aria-label="Specify other mentorship session types"
                              />
                              {errors.sessionTypesOther && (
                                <p role="alert" className="text-xs font-medium text-[#AE0A09] mt-1">
                                  {errors.sessionTypesOther}
                                </p>
                              )}
                            </div>
                          )}
                        </FieldWrapper>

                        <FieldWrapper
                          number="21"
                          label="Which category of individuals would you prefer mentoring?"
                          required
                          helper="Select all that apply."
                          error={errors.menteeCategories}
                        >
                          <CheckboxGrid
                            name="menteeCategories"
                            options={MENTEE_CATEGORIES}
                            selected={formData.menteeCategories}
                            onChange={(next) => setField('menteeCategories', next)}
                            hasError={Boolean(errors.menteeCategories)}
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="22"
                          label="Are there any specific topics or types of queries you would NOT be comfortable addressing?"
                          htmlFor="excludedTopics"
                        >
                          <TextArea
                            id="excludedTopics"
                            rows={2}
                            value={formData.excludedTopics}
                            maxLength={FIELD_LIMITS.excludedTopics}
                            onChange={(e) => setField('excludedTopics', e.target.value)}
                            placeholder="e.g. Live case legal advice, referral guarantees, criminal litigation…"
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="23"
                          label="Would you be comfortable mentoring the same student for multiple sessions?"
                        >
                          <RadioGroup
                            name="multipleSessions"
                            options={MULTIPLE_SESSIONS_OPTIONS}
                            value={formData.multipleSessions}
                            onChange={(v) =>
                              setField('multipleSessions', v as MentorFormData['multipleSessions'])
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="24"
                          label="Would you be willing to share practical resources, career roadmaps, reading recommendations or guidance material during sessions?"
                        >
                          <RadioGroup
                            name="shareResources"
                            options={SHARE_RESOURCES_OPTIONS}
                            value={formData.shareResources}
                            onChange={(v) =>
                              setField('shareResources', v as MentorFormData['shareResources'])
                            }
                          />
                        </FieldWrapper>
                      </div>
                    )}

                    {/* SECTION 4: SESSION PREFERENCES */}
                    {currentStep === 3 && (
                      <div className="space-y-7">
                        <FieldWrapper
                          number="25"
                          label="Preferred mode of conducting mentorship sessions"
                          required
                          error={errors.meetingModes}
                        >
                          <CheckboxGrid
                            name="meetingModes"
                            options={MEETING_MODES}
                            selected={formData.meetingModes}
                            onChange={(next) => setField('meetingModes', next)}
                            hasError={Boolean(errors.meetingModes)}
                          />
                          {formData.meetingModes.includes('Other') && (
                            <div className="pt-2">
                              <TextInput
                                id="meetingModeOther"
                                value={formData.meetingModeOther}
                                maxLength={FIELD_LIMITS.meetingModeOther}
                                hasError={Boolean(errors.meetingModeOther)}
                                onChange={(e) => setField('meetingModeOther', e.target.value)}
                                placeholder="Specify other meeting platform"
                                aria-label="Specify other meeting platform"
                              />
                              {errors.meetingModeOther && (
                                <p role="alert" className="text-xs font-medium text-[#AE0A09] mt-1">
                                  {errors.meetingModeOther}
                                </p>
                              )}
                            </div>
                          )}
                        </FieldWrapper>

                        <FieldWrapper
                          number="26"
                          label="Preferred duration of each session"
                          required
                          error={errors.sessionDurations}
                        >
                          <CheckboxGrid
                            name="sessionDurations"
                            options={SESSION_DURATIONS}
                            selected={formData.sessionDurations}
                            onChange={(next) => setField('sessionDurations', next)}
                            hasError={Boolean(errors.sessionDurations)}
                          />
                          {formData.sessionDurations.includes('Other (Please specify)') && (
                            <div className="pt-2">
                              <TextInput
                                id="sessionDurationOther"
                                value={formData.sessionDurationOther}
                                maxLength={FIELD_LIMITS.sessionDurationOther}
                                hasError={Boolean(errors.sessionDurationOther)}
                                onChange={(e) => setField('sessionDurationOther', e.target.value)}
                                placeholder="Specify other duration (e.g. 2 hours)"
                                aria-label="Specify other session duration"
                              />
                              {errors.sessionDurationOther && (
                                <p role="alert" className="text-xs font-medium text-[#AE0A09] mt-1">
                                  {errors.sessionDurationOther}
                                </p>
                              )}
                            </div>
                          )}
                        </FieldWrapper>

                        <FieldWrapper
                          number="27"
                          label="Maximum number of sessions you can conduct per day"
                        >
                          <RadioGroup
                            name="maxSessionsPerDay"
                            options={MAX_SESSIONS_PER_DAY}
                            value={formData.maxSessionsPerDay}
                            onChange={(v) =>
                              setField('maxSessionsPerDay', v as MentorFormData['maxSessionsPerDay'])
                            }
                            layout="grid"
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="28"
                          label="How many sessions can you comfortably conduct per week?"
                        >
                          <RadioGroup
                            name="sessionsPerWeek"
                            options={SESSIONS_PER_WEEK}
                            value={formData.sessionsPerWeek}
                            onChange={(v) =>
                              setField('sessionsPerWeek', v as MentorFormData['sessionsPerWeek'])
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="29"
                          label="Would you prefer a buffer period between consecutive sessions?"
                          error={errors.bufferPeriodOther}
                        >
                          <RadioGroup
                            name="bufferPeriod"
                            options={BUFFER_PERIODS}
                            value={formData.bufferPeriod}
                            onChange={(v) =>
                              setField('bufferPeriod', v as MentorFormData['bufferPeriod'])
                            }
                          />
                          {formData.bufferPeriod === 'Other' && (
                            <div className="pt-2">
                              <TextInput
                                id="bufferPeriodOther"
                                value={formData.bufferPeriodOther}
                                maxLength={FIELD_LIMITS.bufferPeriodOther}
                                hasError={Boolean(errors.bufferPeriodOther)}
                                onChange={(e) => setField('bufferPeriodOther', e.target.value)}
                                placeholder="Specify preferred buffer period"
                                aria-label="Specify preferred buffer period"
                              />
                            </div>
                          )}
                        </FieldWrapper>

                        <FieldWrapper
                          number="30"
                          label="Are you comfortable conducting sessions with students individually only, or would you also consider small group sessions?"
                        >
                          <RadioGroup
                            name="sessionFormat"
                            options={SESSION_FORMATS}
                            value={formData.sessionFormat}
                            onChange={(v) =>
                              setField('sessionFormat', v as MentorFormData['sessionFormat'])
                            }
                          />
                        </FieldWrapper>
                      </div>
                    )}

                    {/* SECTION 5: AVAILABILITY & SCHEDULING */}
                    {currentStep === 4 && (
                      <div className="space-y-7">
                        <FieldWrapper
                          number="31"
                          label="Select all the days you are generally available"
                          required
                          error={errors.availableDays}
                        >
                          <CheckboxGrid
                            name="availableDays"
                            options={DAYS_OF_WEEK}
                            selected={formData.availableDays}
                            onChange={(next) => setField('availableDays', next)}
                            hasError={Boolean(errors.availableDays)}
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="32"
                          label="Mention your exact available timings for each selected day."
                          htmlFor="exactTimings"
                          helper="Example: Monday: 5:00 PM – 8:00 PM · Wednesday: 6:00 PM – 9:00 PM · Saturday: 11:00 AM – 2:00 PM"
                        >
                          {formData.availableDays.length > 0 && (
                            <div className="pb-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setField(
                                    'exactTimings',
                                    formatExactTimingsTemplate(
                                      formData.availableDays,
                                      formData.exactTimings,
                                    ),
                                  )
                                }
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#AE0A09] hover:text-[#7B1417] underline underline-offset-4 cursor-pointer ll-focus"
                              >
                                <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Insert template for selected days</span>
                              </button>
                            </div>
                          )}
                          <TextArea
                            id="exactTimings"
                            rows={4}
                            value={formData.exactTimings}
                            maxLength={FIELD_LIMITS.exactTimings}
                            onChange={(e) => setField('exactTimings', e.target.value)}
                            placeholder={`Monday: 5:00 PM – 8:00 PM\nWednesday: 6:00 PM – 9:00 PM\nSaturday: 11:00 AM – 2:00 PM`}
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="33"
                          label="Preferred time slots"
                          error={errors.preferredTimeSlotsOther}
                        >
                          <CheckboxGrid
                            name="preferredTimeSlots"
                            options={TIME_SLOTS}
                            selected={formData.preferredTimeSlots}
                            onChange={(next) => setField('preferredTimeSlots', next)}
                          />
                          {formData.preferredTimeSlots.includes('Other') && (
                            <div className="pt-2">
                              <TextInput
                                id="preferredTimeSlotsOther"
                                value={formData.preferredTimeSlotsOther}
                                maxLength={FIELD_LIMITS.preferredTimeSlotsOther}
                                hasError={Boolean(errors.preferredTimeSlotsOther)}
                                onChange={(e) => setField('preferredTimeSlotsOther', e.target.value)}
                                placeholder="Specify other preferred time slot(s)"
                                aria-label="Specify other preferred time slots"
                              />
                            </div>
                          )}
                        </FieldWrapper>

                        <FieldWrapper
                          number="34"
                          label="Time Zone"
                          required
                          error={errors.timeZone || errors.timeZoneOther}
                        >
                          <RadioGroup
                            name="timeZone"
                            options={TIME_ZONE_OPTIONS}
                            value={formData.timeZone}
                            onChange={(v) => setField('timeZone', v)}
                          />
                          {formData.timeZone === 'Other (Please specify)' && (
                            <div className="pt-2">
                              <TextInput
                                id="timeZoneOther"
                                value={formData.timeZoneOther}
                                maxLength={FIELD_LIMITS.timeZoneOther}
                                hasError={Boolean(errors.timeZoneOther)}
                                onChange={(e) => setField('timeZoneOther', e.target.value)}
                                placeholder="e.g. GMT / BST (London), EST (New York), SGT (Singapore)"
                                aria-label="Specify time zone"
                              />
                            </div>
                          )}
                        </FieldWrapper>

                        <FieldWrapper
                          number="35"
                          label="How much advance notice would you prefer before a session is booked?"
                        >
                          <RadioGroup
                            name="bookingNotice"
                            options={BOOKING_NOTICES}
                            value={formData.bookingNotice}
                            onChange={(v) =>
                              setField('bookingNotice', v as MentorFormData['bookingNotice'])
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="36"
                          label="How frequently can you update your availability?"
                        >
                          <RadioGroup
                            name="availabilityUpdateFreq"
                            options={AVAILABILITY_UPDATE_FREQS}
                            value={formData.availabilityUpdateFreq}
                            onChange={(v) =>
                              setField(
                                'availabilityUpdateFreq',
                                v as MentorFormData['availabilityUpdateFreq'],
                              )
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="37"
                          label="Are there any dates or periods when you are generally unavailable (holidays, examination periods, professional commitments, etc.)?"
                          htmlFor="blackoutPeriods"
                        >
                          <TextArea
                            id="blackoutPeriods"
                            rows={2}
                            value={formData.blackoutPeriods}
                            maxLength={FIELD_LIMITS.blackoutPeriods}
                            onChange={(e) => setField('blackoutPeriods', e.target.value)}
                            placeholder="e.g. Court vacation in June, year-end deal closures…"
                          />
                        </FieldWrapper>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <FieldWrapper
                            number="38"
                            label="Would you prefer to receive a weekly or monthly booking schedule?"
                          >
                            <RadioGroup
                              name="schedulePreference"
                              options={SCHEDULE_PREFERENCES}
                              value={formData.schedulePreference}
                              onChange={(v) =>
                                setField(
                                  'schedulePreference',
                                  v as MentorFormData['schedulePreference'],
                                )
                              }
                            />
                          </FieldWrapper>

                          <FieldWrapper
                            number="39"
                            label="How would you prefer to receive booking notifications?"
                          >
                            <RadioGroup
                              name="notificationChannel"
                              options={NOTIFICATION_CHANNELS}
                              value={formData.notificationChannel}
                              onChange={(v) =>
                                setField(
                                  'notificationChannel',
                                  v as MentorFormData['notificationChannel'],
                                )
                              }
                            />
                          </FieldWrapper>
                        </div>
                      </div>
                    )}

                    {/* SECTION 6: BOOKING, CANCELLATION & RESCHEDULING */}
                    {currentStep === 5 && (
                      <div className="space-y-7">
                        <FieldWrapper
                          number="40"
                          label="How much advance notice would you require if a student wishes to reschedule?"
                          error={errors.rescheduleNoticeOther}
                        >
                          <RadioGroup
                            name="rescheduleNotice"
                            options={RESCHEDULE_NOTICES}
                            value={formData.rescheduleNotice}
                            onChange={(v) =>
                              setField('rescheduleNotice', v as MentorFormData['rescheduleNotice'])
                            }
                          />
                          {formData.rescheduleNotice === 'Other' && (
                            <div className="pt-2">
                              <TextInput
                                id="rescheduleNoticeOther"
                                value={formData.rescheduleNoticeOther}
                                maxLength={FIELD_LIMITS.rescheduleNoticeOther}
                                hasError={Boolean(errors.rescheduleNoticeOther)}
                                onChange={(e) => setField('rescheduleNoticeOther', e.target.value)}
                                placeholder="Specify advance notice window"
                                aria-label="Specify advance rescheduling notice"
                              />
                            </div>
                          )}
                        </FieldWrapper>

                        <FieldWrapper
                          number="41"
                          label="In case you become unavailable after a booking is confirmed, how much advance notice can you generally provide?"
                          htmlFor="mentorCancelNotice"
                        >
                          <TextInput
                            id="mentorCancelNotice"
                            value={formData.mentorCancelNotice}
                            maxLength={FIELD_LIMITS.mentorCancelNotice}
                            onChange={(e) => setField('mentorCancelNotice', e.target.value)}
                            placeholder="e.g. At least 24 hours, except urgent court/client emergencies"
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="42"
                          label="Would you be comfortable with a rescheduling policy under which students must request changes at least 24 hours before the scheduled session?"
                        >
                          <RadioGroup
                            name="policy24HrComfort"
                            options={YES_NO_DISCUSSION}
                            value={formData.policy24HrComfort}
                            onChange={(v) =>
                              setField('policy24HrComfort', v as MentorFormData['policy24HrComfort'])
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="43"
                          label="In case of an emergency or unavoidable professional commitment, would you be willing to coordinate an alternative slot with the student through the Legally Lit team?"
                        >
                          <RadioGroup
                            name="emergencyCoordination"
                            options={YES_NO}
                            value={formData.emergencyCoordination}
                            onChange={(v) =>
                              setField(
                                'emergencyCoordination',
                                v as MentorFormData['emergencyCoordination'],
                              )
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="44"
                          label="Would you be comfortable with Legally Lit coordinating all cancellations, rescheduling requests and booking-related communication?"
                        >
                          <RadioGroup
                            name="teamCancellationMgmt"
                            options={YES_NO}
                            value={formData.teamCancellationMgmt}
                            onChange={(v) =>
                              setField(
                                'teamCancellationMgmt',
                                v as MentorFormData['teamCancellationMgmt'],
                              )
                            }
                          />
                        </FieldWrapper>
                      </div>
                    )}

                    {/* SECTION 7: PROFESSIONAL FEES & COMMERCIAL TERMS */}
                    {currentStep === 6 && (
                      <div className="space-y-7">
                        <FieldWrapper
                          number="45"
                          label="What is your preferred professional fee per session?"
                          htmlFor="preferredFee"
                          helper="Mention currency (e.g. INR 1,500 per 30-min session, USD 40, or Pro bono)."
                        >
                          <TextInput
                            id="preferredFee"
                            value={formData.preferredFee}
                            maxLength={FIELD_LIMITS.preferredFee}
                            onChange={(e) => setField('preferredFee', e.target.value)}
                            placeholder="e.g. ₹1,500 per session / Pro bono"
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="46"
                          label="Please specify the fee corresponding to your preferred session duration"
                          helper="Leave blank for durations you do not offer."
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
                            {(
                              [
                                ['fee15', '15 Minutes'],
                                ['fee30', '30 Minutes'],
                                ['fee45', '45 Minutes'],
                                ['fee60', '60 Minutes'],
                                ['fee90', '90 Minutes'],
                              ] as const
                            ).map(([key, label]) => (
                              <div key={key} className="space-y-1.5">
                                <label
                                  htmlFor={key}
                                  className="block text-xs font-medium text-zinc-600"
                                >
                                  {label}
                                </label>
                                <TextInput
                                  id={key}
                                  value={formData[key]}
                                  maxLength={FIELD_LIMITS.fee}
                                  onChange={(e) => setField(key, e.target.value)}
                                  placeholder="e.g. ₹1,000"
                                  className="tabular-nums"
                                />
                              </div>
                            ))}
                          </div>
                        </FieldWrapper>

                        <FieldWrapper number="47" label="Are your proposed fees negotiable?">
                          <RadioGroup
                            name="feesNegotiable"
                            options={FEES_NEGOTIABLE_OPTIONS}
                            value={formData.feesNegotiable}
                            onChange={(v) =>
                              setField('feesNegotiable', v as MentorFormData['feesNegotiable'])
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="48"
                          label="Are you comfortable with Legally Lit facilitating student bookings, collecting payments and coordinating the payout process?"
                        >
                          <RadioGroup
                            name="paymentFacilitation"
                            options={YES_NO_DISCUSSION}
                            value={formData.paymentFacilitation}
                            onChange={(v) =>
                              setField(
                                'paymentFacilitation',
                                v as MentorFormData['paymentFacilitation'],
                              )
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper number="49" label="Are you registered under GST?">
                          <RadioGroup
                            name="gstRegistered"
                            options={GST_OPTIONS}
                            value={formData.gstRegistered}
                            onChange={(v) =>
                              setField('gstRegistered', v as MentorFormData['gstRegistered'])
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="50"
                          label="Any additional commercial terms or conditions you would like us to consider?"
                          htmlFor="commercialTerms"
                        >
                          <TextArea
                            id="commercialTerms"
                            rows={3}
                            value={formData.commercialTerms}
                            maxLength={FIELD_LIMITS.commercialTerms}
                            onChange={(e) => setField('commercialTerms', e.target.value)}
                            placeholder="Payout cadence, invoicing preferences, pro-bono slots for scholarship students, etc."
                          />
                        </FieldWrapper>
                      </div>
                    )}

                    {/* SECTION 8: WEBSITE PROFILE & CONSENT */}
                    {currentStep === 7 && (
                      <div className="space-y-7">
                        <FieldWrapper
                          number="51"
                          label="Would you consent to displaying the following information on the Legally Lit website?"
                          helper="Uncheck any item you would prefer to keep off your public mentor profile."
                        >
                          <div className="flex items-center gap-4 pb-2 text-xs">
                            <button
                              type="button"
                              onClick={() => setField('displayConsents', [...DISPLAY_CONSENTS])}
                              className="text-[#AE0A09] font-medium hover:underline cursor-pointer ll-focus"
                            >
                              Select all
                            </button>
                            <span className="text-zinc-300" aria-hidden="true">
                              ·
                            </span>
                            <button
                              type="button"
                              onClick={() => setField('displayConsents', [])}
                              className="text-zinc-600 hover:text-[#0A0A0C] hover:underline cursor-pointer ll-focus"
                            >
                              Clear all
                            </button>
                          </div>
                          <CheckboxGrid
                            name="displayConsents"
                            options={DISPLAY_CONSENTS}
                            selected={formData.displayConsents}
                            onChange={(next) => setField('displayConsents', next)}
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="52"
                          label="Would you be comfortable with students viewing your professional profile before booking a session?"
                        >
                          <RadioGroup
                            name="profileVisibleBeforeBooking"
                            options={YES_NO}
                            value={formData.profileVisibleBeforeBooking}
                            onChange={(v) =>
                              setField(
                                'profileVisibleBeforeBooking',
                                v as MentorFormData['profileVisibleBeforeBooking'],
                              )
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="53"
                          label="Would you be comfortable with Legally Lit using your professional photograph, bio and designation for promotional posts, website listings and mentorship-related announcements?"
                        >
                          <RadioGroup
                            name="promotionalUsageConsent"
                            options={PROMO_CONSENT_OPTIONS}
                            value={formData.promotionalUsageConsent}
                            onChange={(v) =>
                              setField(
                                'promotionalUsageConsent',
                                v as MentorFormData['promotionalUsageConsent'],
                              )
                            }
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="54"
                          label="Would you be comfortable receiving student queries and booking-related communication through official Legally Lit channels rather than sharing your personal contact details?"
                        >
                          <RadioGroup
                            name="officialChannelComms"
                            options={YES_NO}
                            value={formData.officialChannelComms}
                            onChange={(v) =>
                              setField(
                                'officialChannelComms',
                                v as MentorFormData['officialChannelComms'],
                              )
                            }
                          />
                        </FieldWrapper>
                      </div>
                    )}

                    {/* SECTION 9: ADDITIONAL INFORMATION */}
                    {currentStep === 8 && (
                      <div className="space-y-6">
                        <FieldWrapper
                          number="55"
                          label="Is there anything else you would like us to know about your professional background or mentorship preferences?"
                          htmlFor="additionalBackground"
                        >
                          <TextArea
                            id="additionalBackground"
                            rows={3}
                            value={formData.additionalBackground}
                            maxLength={FIELD_LIMITS.additionalBackground}
                            onChange={(e) => setField('additionalBackground', e.target.value)}
                            placeholder="Share any context that helps us represent your experience accurately."
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="56"
                          label="Do you have any suggestions that could improve the One-on-One Mentorship Programme?"
                          htmlFor="programmeSuggestions"
                        >
                          <TextArea
                            id="programmeSuggestions"
                            rows={3}
                            value={formData.programmeSuggestions}
                            maxLength={FIELD_LIMITS.programmeSuggestions}
                            onChange={(e) => setField('programmeSuggestions', e.target.value)}
                            placeholder="Ideas on student preparation, session formats, or follow-ups…"
                          />
                        </FieldWrapper>

                        <FieldWrapper
                          number="57"
                          label="Is there any additional information or documentation you would like to share?"
                          htmlFor="additionalInfo"
                        >
                          <TextArea
                            id="additionalInfo"
                            rows={3}
                            value={formData.additionalInfo}
                            maxLength={FIELD_LIMITS.additionalInfo}
                            onChange={(e) => setField('additionalInfo', e.target.value)}
                            placeholder="Links to published articles, portfolios, or additional notes…"
                          />
                        </FieldWrapper>
                      </div>
                    )}

                    {/* SECTION 10: DECLARATION & CONFIRMATION */}
                    {currentStep === 9 && (
                      <div className="space-y-8">
                        {/* Quick Pre-Submit Snapshot */}
                        <div className="p-5 bg-[#F9F8F6] border border-zinc-200 space-y-3">
                          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">
                            Submission Summary
                          </h2>
                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                            <div>
                              <dt className="text-xs text-zinc-500">Applicant</dt>
                              <dd className="font-medium text-[#0A0A0C]">
                                {formData.fullName || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-zinc-500">Email</dt>
                              <dd className="font-medium text-[#0A0A0C] break-all">
                                {formData.email || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-zinc-500">Role &amp; Organisation</dt>
                              <dd className="font-medium text-[#0A0A0C]">
                                {[formData.designation, formData.organisation]
                                  .filter(Boolean)
                                  .join(', ') || '—'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-zinc-500">Practice Areas</dt>
                              <dd className="font-medium text-[#0A0A0C]">
                                {formData.expertiseAreas.length > 0
                                  ? `${formData.expertiseAreas.length} selected`
                                  : 'None selected'}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        {incompleteSummary.length > 0 && (
                          <div
                            role="alert"
                            className="p-4 bg-[#FEE2E2]/60 border border-[#AE0A09]/35 space-y-2 text-sm text-[#7B1417]"
                          >
                            <p className="font-semibold">
                              Please complete the following required sections before submitting:
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {incompleteSummary.map((idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => goToStep(idx, true)}
                                  className="px-3 py-1 bg-white border border-[#AE0A09]/40 text-xs font-medium text-[#7B1417] hover:border-[#AE0A09] cursor-pointer ll-focus"
                                >
                                  {FORM_SECTIONS[idx].numberLabel}. {FORM_SECTIONS[idx].shortTitle}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <FieldWrapper
                          label="Please confirm the following declarations"
                          required
                          error={errors.declarationChecks}
                        >
                          <div className="space-y-2.5 pt-1">
                            <button
                              type="button"
                              onClick={() => setField('declarationChecks', [...DECLARATIONS])}
                              className="text-xs font-medium text-[#AE0A09] hover:underline cursor-pointer ll-focus mb-1"
                            >
                              Check all 6 declarations
                            </button>
                            {DECLARATIONS.map((statement) => {
                              const checked = formData.declarationChecks.includes(statement);
                              return (
                                <label
                                  key={statement}
                                  className={`flex items-start gap-3.5 p-4 border cursor-pointer transition-colors duration-150 ${
                                    checked
                                      ? 'border-[#0A0A0C] bg-[#0A0A0C]/[0.02] text-[#0A0A0C]'
                                      : errors.declarationChecks
                                        ? 'border-[#AE0A09]/50 bg-white text-zinc-700'
                                        : 'border-zinc-200 bg-white hover:border-zinc-400 text-zinc-700'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleDeclaration(statement)}
                                    className="sr-only peer"
                                  />
                                  <span
                                    aria-hidden="true"
                                    className={`mt-0.5 w-4 h-4 shrink-0 border flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#AE0A09] peer-focus-visible:ring-offset-1 ${
                                      checked
                                        ? 'bg-[#0A0A0C] border-[#0A0A0C] text-white'
                                        : 'border-zinc-300 bg-white'
                                    }`}
                                  >
                                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                                  </span>
                                  <span className="text-sm leading-relaxed">{statement}</span>
                                </label>
                              );
                            })}
                          </div>
                        </FieldWrapper>

                        <div className="pt-4 border-t border-zinc-200">
                          <label
                            className={`flex items-start gap-3.5 p-5 border cursor-pointer transition-colors duration-150 ${
                              formData.finalConfirmation
                                ? 'border-[#AE0A09] bg-[#AE0A09]/[0.04] text-[#0A0A0C]'
                                : errors.finalConfirmation
                                  ? 'border-[#AE0A09] bg-white text-zinc-800'
                                  : 'border-zinc-300 bg-[#F9F8F6] hover:border-[#0A0A0C] text-zinc-800'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={formData.finalConfirmation}
                              onChange={(e) => setField('finalConfirmation', e.target.checked)}
                              className="sr-only peer"
                            />
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 w-5 h-5 shrink-0 border flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#AE0A09] peer-focus-visible:ring-offset-1 ${
                                formData.finalConfirmation
                                  ? 'bg-[#AE0A09] border-[#AE0A09] text-white'
                                  : 'border-zinc-400 bg-white'
                              }`}
                            >
                              {formData.finalConfirmation && (
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              )}
                            </span>
                            <div className="space-y-1">
                              <p className="text-sm font-semibold text-[#0A0A0C]">
                                Final Confirmation *
                              </p>
                              <p className="text-sm text-zinc-600 leading-relaxed">
                                I agree to the above declarations and consent to being contacted by the Legally Lit team regarding the onboarding process.
                              </p>
                            </div>
                          </label>
                          {errors.finalConfirmation && (
                            <p
                              role="alert"
                              className="flex items-center gap-1.5 text-xs font-medium text-[#AE0A09] mt-2"
                            >
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{errors.finalConfirmation}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Navigation Footer Bar */}
              <div className="px-6 sm:px-10 lg:px-12 py-5 bg-[#F9F8F6] border-t border-zinc-200 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={currentStep === 0 || submitting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-zinc-300 bg-white text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer ll-focus"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Previous</span>
                </button>

                {currentStep < FORM_SECTIONS.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="group inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium bg-[#0A0A0C] text-white hover:bg-[#AE0A09] transition-colors cursor-pointer ll-focus"
                  >
                    <span>Save &amp; Continue</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium bg-[#AE0A09] text-white hover:bg-[#7B1417] transition-colors disabled:opacity-60 cursor-pointer ll-focus"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Submitting…</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {PREVIEW_MODE_SKIP_REQUIRED
                            ? 'Preview Receipt (No Upload)'
                            : 'Submit Application'}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
