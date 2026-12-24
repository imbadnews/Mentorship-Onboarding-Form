export type ApplicationStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'waitlisted'
  | 'declined';

export interface MentorFormData {
  // Section 1: Personal & Professional Details
  fullName: string;
  email: string;
  whatsapp: string;
  designation: string;
  organisation: string;
  location: string;
  linkedinUrl: string;
  yearsExperience: string;
  education: string;
  previousOrganisations: string;
  barCouncilDetails: string;
  languages: string;
  cvFileName: string;
  cvLink: string;
  hasCvAttachment: boolean;
  photoFileName: string;
  photoLink: string;
  photoThumbnailDataUrl: string;

  // Section 2: Professional Profile & Expertise
  bio: string;
  expertiseAreas: string[];
  expertiseOther: string;
  specificSubjects: string;
  achievements: string;
  specialisedIndustries: string;

  // Section 3: Mentorship Services
  sessionTypes: string[];
  sessionTypesOther: string;
  menteeCategories: string[];
  excludedTopics: string;
  multipleSessions: '' | 'Yes' | 'No' | 'Depending on availability';
  shareResources: '' | 'Yes' | 'No' | 'Depending on the session';

  // Section 4: Session Preferences
  meetingModes: string[];
  meetingModeOther: string;
  sessionDurations: string[];
  sessionDurationOther: string;
  maxSessionsPerDay: '' | '1' | '2' | '3' | '4' | '5' | 'More than 5' | 'Flexible';
  sessionsPerWeek: '' | '1–2' | '3–5' | '6–10' | 'More than 10' | 'Flexible';
  bufferPeriod: '' | 'No buffer required' | '10 minutes' | '15 minutes' | '30 minutes' | 'Other';
  bufferPeriodOther: string;
  sessionFormat: '' | 'One-on-One Only' | 'Small Group Sessions' | 'Both';

  // Section 5: Availability & Scheduling
  availableDays: string[];
  exactTimings: string;
  preferredTimeSlots: string[];
  preferredTimeSlotsOther: string;
  timeZone: string;
  timeZoneOther: string;
  bookingNotice: '' | '24 Hours' | '48 Hours' | '72 Hours' | '1 Week';
  availabilityUpdateFreq: '' | 'Weekly' | 'Bi-weekly' | 'Monthly' | 'Only when there is a change';
  blackoutPeriods: string;
  schedulePreference: '' | 'Weekly' | 'Monthly' | 'Both are fine';
  notificationChannel: '' | 'Email' | 'WhatsApp' | 'Both';

  // Section 6: Booking, Cancellation & Rescheduling
  rescheduleNotice: '' | '12 Hours' | '24 Hours' | '48 Hours' | 'Other';
  rescheduleNoticeOther: string;
  mentorCancelNotice: string;
  policy24HrComfort: '' | 'Yes' | 'No' | 'Open to discussion';
  emergencyCoordination: '' | 'Yes' | 'No';
  teamCancellationMgmt: '' | 'Yes' | 'No';

  // Section 7: Professional Fees & Commercial Terms
  preferredFee: string;
  fee15: string;
  fee30: string;
  fee45: string;
  fee60: string;
  fee90: string;
  feesNegotiable: '' | 'Yes' | 'No' | 'Depending on the engagement terms';
  paymentFacilitation: '' | 'Yes' | 'No' | 'Open to discussion';
  gstRegistered: '' | 'Yes' | 'No' | 'Not Applicable';
  commercialTerms: string;

  // Section 8: Website Profile & Consent
  displayConsents: string[];
  profileVisibleBeforeBooking: '' | 'Yes' | 'No';
  promotionalUsageConsent: '' | 'Yes' | 'No' | 'Only with prior approval';
  officialChannelComms: '' | 'Yes' | 'No';

  // Section 9: Additional Information
  additionalBackground: string;
  programmeSuggestions: string;
  additionalInfo: string;

  // Section 10: Declaration & Confirmation
  declarationChecks: string[];
  finalConfirmation: boolean;
}

export interface CvAttachmentDraft {
  fileName: string;
  mimeType: 'application/pdf';
  sizeBytes: number;
  dataUrl: string;
}

export interface MentorApplicationRecord extends MentorFormData {
  id: string;
  referenceCode: string;
  status: ApplicationStatus;
  adminNotes: string;
  submittedAtIso: string;
  updatedAtIso: string;
}

export interface SectionDefinition {
  id: string;
  index: number;
  numberLabel: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  questionRange: string;
}

export type ValidationErrors = Partial<Record<keyof MentorFormData, string>>;

export type AppView = 'landing' | 'form' | 'confirmation' | 'sync';
