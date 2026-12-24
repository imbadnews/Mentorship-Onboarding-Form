import type { ApplicationStatus, MentorFormData, SectionDefinition } from '../types/mentor';

export const ADMIN_EMAIL = 'saumyasrivv@gmail.com';
export const DRAFT_STORAGE_KEY = 'legally_lit_mentor_draft_v1';

// Production mode: enforce all mandatory checks and submit live to Firestore
export const PREVIEW_MODE_SKIP_REQUIRED = false;

// Google Workspace destination names & minimal scopes
export const GOOGLE_SHEET_NAME = 'mentorship details';
export const GOOGLE_DRIVE_FOLDER_NAME = 'Legally Lit - Mentor Uploads';
export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/spreadsheets',
] as const;

// Exact field length limits synchronized with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  fullName: 160,
  email: 200,
  whatsapp: 40,
  designation: 160,
  organisation: 200,
  location: 160,
  linkedinUrl: 350,
  yearsExperience: 60,
  education: 600,
  previousOrganisations: 800,
  barCouncilDetails: 300,
  languages: 300,
  cvFileName: 240,
  cvLink: 500,
  photoFileName: 240,
  photoLink: 500,
  photoThumbnailDataUrl: 120000,
  bio: 2500,
  expertiseOther: 400,
  specificSubjects: 1500,
  achievements: 2000,
  specialisedIndustries: 1200,
  sessionTypesOther: 400,
  excludedTopics: 1000,
  meetingModeOther: 200,
  sessionDurationOther: 200,
  bufferPeriodOther: 200,
  exactTimings: 1200,
  preferredTimeSlotsOther: 300,
  timeZone: 120,
  timeZoneOther: 160,
  blackoutPeriods: 1000,
  rescheduleNoticeOther: 200,
  mentorCancelNotice: 300,
  preferredFee: 300,
  fee: 80,
  commercialTerms: 1500,
  additionalBackground: 1500,
  programmeSuggestions: 1500,
  additionalInfo: 1500,
  adminNotes: 3000,
  maxCvBytes: 380000,
} as const;

export const FORM_SECTIONS: SectionDefinition[] = [
  {
    id: 'personal-details',
    index: 0,
    numberLabel: '01',
    shortTitle: 'Personal & Professional',
    title: 'Personal & Professional Details',
    subtitle: 'Introduce your current role, credentials, contact channels, CV, and profile photograph.',
    questionRange: 'Questions 1–14',
  },
  {
    id: 'profile-expertise',
    index: 1,
    numberLabel: '02',
    shortTitle: 'Profile & Expertise',
    title: 'Professional Profile & Expertise',
    subtitle: 'Share the biography, practice areas, and career milestones featured on your mentor profile.',
    questionRange: 'Questions 15–19',
  },
  {
    id: 'mentorship-services',
    index: 2,
    numberLabel: '03',
    shortTitle: 'Mentorship Services',
    title: 'Mentorship Services',
    subtitle: 'Define the session topics, mentee cohorts, and continuity preferences you are comfortable offering.',
    questionRange: 'Questions 20–24',
  },
  {
    id: 'session-preferences',
    index: 3,
    numberLabel: '04',
    shortTitle: 'Session Preferences',
    title: 'Session Preferences',
    subtitle: 'Choose your preferred session durations, pacing, and buffer periods for one-on-one Zoom sessions.',
    questionRange: 'Questions 25–28',
  },
  {
    id: 'availability',
    index: 4,
    numberLabel: '05',
    shortTitle: 'Availability & Scheduling',
    title: 'Availability & Scheduling',
    subtitle: 'Help us coordinate bookings accurately across your preferred days, windows, and time zone.',
    questionRange: 'Questions 29–36',
  },
  {
    id: 'cancellation-policy',
    index: 5,
    numberLabel: '06',
    shortTitle: 'Booking & Rescheduling',
    title: 'Booking, Cancellation & Rescheduling',
    subtitle: 'Confirm your expectations for advance notice, rescheduling, and unavoidable changes.',
    questionRange: 'Questions 37–40',
  },
  {
    id: 'commercial-terms',
    index: 6,
    numberLabel: '07',
    shortTitle: 'Fees & Commercials',
    title: 'Professional Fees & Commercial Terms',
    subtitle: 'Indicate your session fee structure, negotiability, and GST status.',
    questionRange: 'Questions 41–45',
  },
  {
    id: 'profile-consent',
    index: 7,
    numberLabel: '08',
    shortTitle: 'Profile & Consent',
    title: 'Website Profile & Consent',
    subtitle: 'Choose exactly which details may appear publicly and how you prefer student inquiries routed.',
    questionRange: 'Questions 46–49',
  },
  {
    id: 'additional-info',
    index: 8,
    numberLabel: '09',
    shortTitle: 'Additional Information',
    title: 'Additional Information',
    subtitle: 'Share any further context, suggestions for the programme, or supporting notes.',
    questionRange: 'Questions 50–52',
  },
  {
    id: 'declaration',
    index: 9,
    numberLabel: '10',
    shortTitle: 'Declaration & Submit',
    title: 'Declaration & Confirmation',
    subtitle: 'Review the onboarding declarations and submit your profile for consideration by the Legally Lit team.',
    questionRange: 'Final Confirmation',
  },
];

export const EXPERTISE_AREAS = [
  'Corporate Law',
  'Commercial Laws',
  'Contract Drafting, Review & Negotiation',
  'Intellectual Property Rights',
  'Data Protection & Privacy Laws',
  'Technology & AI Laws',
  'Dispute Resolution & Litigation',
  'Arbitration',
  'Mergers & Acquisitions',
  'Banking & Finance',
  'Competition Law',
  'Media & Entertainment Law',
  'Employment & Labour Laws',
  'Insolvency & Bankruptcy',
  'Taxation',
  'Legal Research & Writing',
  'Judiciary Preparation',
  'Other (Please specify)',
] as const;

export const SESSION_TYPES = [
  'Career Guidance & Career Roadmap',
  'CV / Resume Review',
  'LinkedIn Profile Guidance',
  'Internship Application Strategy',
  'Law Firm Recruitment Preparation',
  'In-house Legal Career Guidance',
  'Specialisation & Practice Area Selection',
  'Practical Legal Skills Guidance',
  'Interview Preparation',
  'Corporate Law Career Guidance',
  'Research Paper & Publication Guidance',
  'Judiciary Preparation Guidance',
  'Higher Education / LLM Guidance',
  'Transition from Litigation to Corporate Law',
  'Other (Please specify)',
] as const;

export const MENTEE_CATEGORIES = [
  'First-Year Law Students',
  'Second-Year Law Students',
  'Third-Year Law Students',
  'Fourth-Year Law Students',
  'Fifth-Year Law Students',
  'Three-Year LL.B. Students',
  'Recent Law Graduates',
  'Young Legal Professionals',
  'Open to All',
] as const;

export const MULTIPLE_SESSIONS_OPTIONS = ['Yes', 'No', 'Depending on availability'] as const;
export const SHARE_RESOURCES_OPTIONS = ['Yes', 'No', 'Depending on the session'] as const;

export const MEETING_MODES = ['Google Meet', 'Zoom', 'Microsoft Teams', 'Other'] as const;

export const SESSION_DURATIONS = [
  '15 Minutes',
  '20 Minutes',
  '30 Minutes',
  '45 Minutes',
  '60 Minutes',
  '90 Minutes',
  'Other (Please specify)',
] as const;

export const MAX_SESSIONS_PER_DAY = ['1', '2', '3', '4', '5', 'More than 5', 'Flexible'] as const;
export const SESSIONS_PER_WEEK = ['1–2', '3–5', '6–10', 'More than 10', 'Flexible'] as const;
export const BUFFER_PERIODS = ['No buffer required', '10 minutes', '15 minutes', '30 minutes', 'Other'] as const;
export const SESSION_FORMATS = ['One-on-One Only', 'Small Group Sessions', 'Both'] as const;

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const TIME_SLOTS = [
  '8:00 AM – 10:00 AM',
  '10:00 AM – 12:00 PM',
  '12:00 PM – 2:00 PM',
  '2:00 PM – 4:00 PM',
  '4:00 PM – 6:00 PM',
  '6:00 PM – 8:00 PM',
  '8:00 PM – 10:00 PM',
  'Other',
] as const;

export const TIME_ZONE_OPTIONS = ['IST (Indian Standard Time)', 'Other (Please specify)'] as const;
export const BOOKING_NOTICES = ['24 Hours', '48 Hours', '72 Hours', '1 Week'] as const;
export const AVAILABILITY_UPDATE_FREQS = [
  'Weekly',
  'Bi-weekly',
  'Monthly',
  'Only when there is a change',
] as const;
export const SCHEDULE_PREFERENCES = ['Weekly', 'Monthly', 'Both are fine'] as const;
export const NOTIFICATION_CHANNELS = ['Email', 'WhatsApp', 'Both'] as const;

export const RESCHEDULE_NOTICES = ['12 Hours', '24 Hours', '48 Hours', 'Other'] as const;
export const YES_NO_DISCUSSION = ['Yes', 'No', 'Open to discussion'] as const;
export const YES_NO = ['Yes', 'No'] as const;
export const FEES_NEGOTIABLE_OPTIONS = ['Yes', 'No', 'Depending on the engagement terms'] as const;
export const GST_OPTIONS = ['Yes', 'No', 'Not Applicable'] as const;
export const PROMO_CONSENT_OPTIONS = ['Yes', 'No', 'Only with prior approval'] as const;

export const DISPLAY_CONSENTS = [
  'Full Name',
  'Professional Photograph',
  'Current Designation',
  'Organisation / Law Firm',
  'Professional Bio',
  'Areas of Expertise',
  'Educational Qualifications',
  'Professional Experience',
  'LinkedIn Profile',
  'Session Duration',
  'Booking Availability',
  'Mentorship Fees (if applicable)',
] as const;

export const DECLARATIONS = [
  'I confirm that all the professional and personal information provided in this form is accurate.',
  'I consent to Legally Lit using my approved professional information for creating and displaying my mentor profile.',
  'I understand that my availability will be used to coordinate student bookings.',
  'I agree to communicate any changes in my availability or professional details to the Legally Lit team.',
  'I understand that submitting this form does not automatically confirm my onboarding.',
  'I agree to follow the mutually agreed booking, cancellation, rescheduling and payment terms.',
] as const;

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; textClass: string; bgClass: string; dotClass: string }
> = {
  pending: {
    label: 'Pending Review',
    textClass: 'text-[#92400E]',
    bgClass: 'bg-[#FEF3C7]',
    dotClass: 'bg-[#D97706]',
  },
  under_review: {
    label: 'Under Review',
    textClass: 'text-[#1E3A8A]',
    bgClass: 'bg-[#DBEAFE]',
    dotClass: 'bg-[#2563EB]',
  },
  approved: {
    label: 'Approved',
    textClass: 'text-[#14532D]',
    bgClass: 'bg-[#DCFCE7]',
    dotClass: 'bg-[#16A34A]',
  },
  waitlisted: {
    label: 'Waitlisted',
    textClass: 'text-[#7C2D12]',
    bgClass: 'bg-[#FFEDD5]',
    dotClass: 'bg-[#EA580C]',
  },
  declined: {
    label: 'Declined',
    textClass: 'text-[#7B1417]',
    bgClass: 'bg-[#FEE2E2]',
    dotClass: 'bg-[#AE0A09]',
  },
};

export const INITIAL_FORM_DATA: MentorFormData = {
  fullName: '',
  email: '',
  whatsapp: '',
  designation: '',
  organisation: '',
  location: '',
  linkedinUrl: '',
  yearsExperience: '',
  education: '',
  previousOrganisations: '',
  barCouncilDetails: '',
  languages: '',
  cvFileName: '',
  cvLink: '',
  hasCvAttachment: false,
  photoFileName: '',
  photoLink: '',
  photoThumbnailDataUrl: '',

  bio: '',
  expertiseAreas: [],
  expertiseOther: '',
  specificSubjects: '',
  achievements: '',
  specialisedIndustries: '',

  sessionTypes: [],
  sessionTypesOther: '',
  menteeCategories: [],
  excludedTopics: '',
  multipleSessions: '',
  shareResources: '',

  meetingModes: ['Zoom'],
  meetingModeOther: '',
  sessionDurations: [],
  sessionDurationOther: '',
  maxSessionsPerDay: '',
  sessionsPerWeek: '',
  bufferPeriod: '',
  bufferPeriodOther: '',
  sessionFormat: 'One-on-One Only',

  availableDays: [],
  exactTimings: '',
  preferredTimeSlots: [],
  preferredTimeSlotsOther: '',
  timeZone: 'IST (Indian Standard Time)',
  timeZoneOther: '',
  bookingNotice: '',
  availabilityUpdateFreq: '',
  blackoutPeriods: '',
  schedulePreference: '',
  notificationChannel: '',

  rescheduleNotice: '',
  rescheduleNoticeOther: '',
  mentorCancelNotice: '',
  policy24HrComfort: '',
  emergencyCoordination: '',
  teamCancellationMgmt: '',

  preferredFee: '',
  fee15: '',
  fee30: '',
  fee45: '',
  fee60: '',
  fee90: '',
  feesNegotiable: '',
  paymentFacilitation: '',
  gstRegistered: '',
  commercialTerms: '',

  displayConsents: [...DISPLAY_CONSENTS],
  profileVisibleBeforeBooking: '',
  promotionalUsageConsent: '',
  officialChannelComms: '',

  additionalBackground: '',
  programmeSuggestions: '',
  additionalInfo: '',

  declarationChecks: [],
  finalConfirmation: false,
};
