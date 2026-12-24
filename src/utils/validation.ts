import { DECLARATIONS, FIELD_LIMITS } from '../constants/formOptions';
import type { MentorApplicationRecord, MentorFormData, ValidationErrors } from '../types/mentor';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function normalizeSafeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^javascript:/i.test(trimmed) || /^data:/i.test(trimmed) || /^vbscript:/i.test(trimmed)) {
    return '';
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^[\w-]+(\.[\w-]+)+/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function isValidOptionalWebUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  const normalized = normalizeSafeUrl(trimmed);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function clampString(value: string, maxLength: number): string {
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}

export function generateReferenceCode(year = 2026, randomValue?: () => number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rng = randomValue ?? (() => Math.random());
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars.charAt(Math.floor(rng() * chars.length) % chars.length);
  }
  return `LL-${year}-${suffix}`;
}

export function generateApplicationId(randomValue?: () => number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const rng = randomValue ?? (() => Math.random());
  let id = 'app_';
  for (let i = 0; i < 16; i += 1) {
    id += chars.charAt(Math.floor(rng() * chars.length) % chars.length);
  }
  return id;
}

export function formatExactTimingsTemplate(days: string[], existingText: string): string {
  if (days.length === 0) return existingText;
  const existingLines = new Map<string, string>();
  for (const line of existingText.split('\n')) {
    const match = line.match(/^([A-Za-z]+)\s*:\s*(.*)$/);
    if (match) {
      existingLines.set(match[1].toLowerCase(), match[2].trim());
    }
  }
  return days
    .map((day) => {
      const existingHours = existingLines.get(day.toLowerCase());
      return `${day}: ${existingHours || '6:00 PM – 8:00 PM'}`;
    })
    .join('\n');
}

export function validateSection(sectionIndex: number, data: MentorFormData): ValidationErrors {
  const errors: ValidationErrors = {};

  switch (sectionIndex) {
    case 0: {
      if (data.fullName.trim().length < 2) {
        errors.fullName = 'Please enter your full name.';
      } else if (data.fullName.length > FIELD_LIMITS.fullName) {
        errors.fullName = `Must be under ${FIELD_LIMITS.fullName} characters.`;
      }

      const email = data.email.trim();
      if (!email) {
        errors.email = 'Please enter your professional email address.';
      } else if (!EMAIL_REGEX.test(email)) {
        errors.email = 'Please enter a valid email address.';
      }

      const whatsapp = data.whatsapp.trim();
      if (whatsapp.length < 6) {
        errors.whatsapp = 'Please enter a valid WhatsApp contact number.';
      }

      if (data.designation.trim().length < 2) {
        errors.designation = 'Please enter your current designation.';
      }
      if (data.organisation.trim().length < 2) {
        errors.organisation = 'Please enter your current organisation, firm, or company.';
      }
      if (data.location.trim().length < 2) {
        errors.location = 'Please enter your city and country.';
      }
      if (!isValidOptionalWebUrl(data.linkedinUrl)) {
        errors.linkedinUrl = 'Please enter a valid web URL (e.g. https://linkedin.com/in/yourname).';
      }
      if (!data.yearsExperience.trim()) {
        errors.yearsExperience = 'Please enter your total years of experience.';
      }
      if (data.education.trim().length < 2) {
        errors.education = 'Please list your educational qualifications.';
      }
      if (data.languages.trim().length < 2) {
        errors.languages = 'Please mention the languages you are comfortable mentoring in.';
      }
      if (!isValidOptionalWebUrl(data.cvLink)) {
        errors.cvLink = 'Please enter a valid https:// URL for your CV link.';
      }
      if (!isValidOptionalWebUrl(data.photoLink)) {
        errors.photoLink = 'Please enter a valid https:// URL for your photo link.';
      }
      break;
    }

    case 1: {
      const bioLen = data.bio.trim().length;
      if (bioLen < 20) {
        errors.bio = 'Please write a short professional bio (aim for 100–150 words).';
      } else if (bioLen > FIELD_LIMITS.bio) {
        errors.bio = `Bio must be under ${FIELD_LIMITS.bio} characters.`;
      }
      if (data.expertiseAreas.length === 0) {
        errors.expertiseAreas = 'Please select at least one area of expertise.';
      }
      if (
        data.expertiseAreas.includes('Other (Please specify)') &&
        !data.expertiseOther.trim()
      ) {
        errors.expertiseOther = 'Please specify your additional area(s) of expertise.';
      }
      break;
    }

    case 2: {
      if (data.sessionTypes.length === 0) {
        errors.sessionTypes = 'Please select at least one type of mentorship session.';
      }
      if (
        data.sessionTypes.includes('Other (Please specify)') &&
        !data.sessionTypesOther.trim()
      ) {
        errors.sessionTypesOther = 'Please specify the other session type(s).';
      }
      if (data.menteeCategories.length === 0) {
        errors.menteeCategories = 'Please select at least one category of mentees.';
      }
      break;
    }

    case 3: {
      if (data.meetingModes.length === 0) {
        errors.meetingModes = 'Please select at least one preferred meeting platform.';
      }
      if (data.meetingModes.includes('Other') && !data.meetingModeOther.trim()) {
        errors.meetingModeOther = 'Please specify your preferred meeting platform.';
      }
      if (data.sessionDurations.length === 0) {
        errors.sessionDurations = 'Please select at least one preferred session duration.';
      }
      if (
        data.sessionDurations.includes('Other (Please specify)') &&
        !data.sessionDurationOther.trim()
      ) {
        errors.sessionDurationOther = 'Please specify your preferred session duration.';
      }
      if (data.bufferPeriod === 'Other' && !data.bufferPeriodOther.trim()) {
        errors.bufferPeriodOther = 'Please specify your preferred buffer period.';
      }
      break;
    }

    case 4: {
      if (data.availableDays.length === 0) {
        errors.availableDays = 'Please select at least one day you are generally available.';
      }
      if (
        data.preferredTimeSlots.includes('Other') &&
        !data.preferredTimeSlotsOther.trim()
      ) {
        errors.preferredTimeSlotsOther = 'Please specify your preferred time slot.';
      }
      if (!data.timeZone.trim()) {
        errors.timeZone = 'Please select your time zone.';
      }
      if (
        data.timeZone === 'Other (Please specify)' &&
        !data.timeZoneOther.trim()
      ) {
        errors.timeZoneOther = 'Please specify your time zone (e.g. GMT+0, EST).';
      }
      break;
    }

    case 5: {
      if (data.rescheduleNotice === 'Other' && !data.rescheduleNoticeOther.trim()) {
        errors.rescheduleNoticeOther = 'Please specify your advance rescheduling notice.';
      }
      break;
    }

    case 6: {
      // Optional fee fields; commercial terms may be negotiable or pro-bono
      break;
    }

    case 7: {
      // Consent preferences captured cleanly with defaults
      break;
    }

    case 8: {
      // Optional additional information
      break;
    }

    case 9: {
      if (data.declarationChecks.length < DECLARATIONS.length) {
        errors.declarationChecks = 'Please confirm all 6 declarations before submitting.';
      }
      if (!data.finalConfirmation) {
        errors.finalConfirmation =
          'Please check the final confirmation box to agree and submit your application.';
      }
      break;
    }

    default:
      break;
  }

  return errors;
}

export function validateAllSections(data: MentorFormData): {
  isValid: boolean;
  errorsBySection: Record<number, ValidationErrors>;
  firstInvalidSection: number | null;
} {
  const errorsBySection: Record<number, ValidationErrors> = {};
  let firstInvalidSection: number | null = null;

  for (let i = 0; i < 10; i += 1) {
    const errs = validateSection(i, data);
    if (Object.keys(errs).length > 0) {
      errorsBySection[i] = errs;
      if (firstInvalidSection === null) {
        firstInvalidSection = i;
      }
    }
  }

  return {
    isValid: firstInvalidSection === null,
    errorsBySection,
    firstInvalidSection,
  };
}

export function sanitizeFormDataForFirestore(data: MentorFormData): MentorFormData {
  return {
    ...data,
    fullName: clampString(data.fullName.trim(), FIELD_LIMITS.fullName),
    email: clampString(data.email.trim().toLowerCase(), FIELD_LIMITS.email),
    whatsapp: clampString(data.whatsapp.trim(), FIELD_LIMITS.whatsapp),
    designation: clampString(data.designation.trim(), FIELD_LIMITS.designation),
    organisation: clampString(data.organisation.trim(), FIELD_LIMITS.organisation),
    location: clampString(data.location.trim(), FIELD_LIMITS.location),
    linkedinUrl: clampString(normalizeSafeUrl(data.linkedinUrl), FIELD_LIMITS.linkedinUrl),
    yearsExperience: clampString(data.yearsExperience.trim(), FIELD_LIMITS.yearsExperience),
    education: clampString(data.education.trim(), FIELD_LIMITS.education),
    previousOrganisations: clampString(data.previousOrganisations.trim(), FIELD_LIMITS.previousOrganisations),
    barCouncilDetails: clampString(data.barCouncilDetails.trim(), FIELD_LIMITS.barCouncilDetails),
    languages: clampString(data.languages.trim(), FIELD_LIMITS.languages),
    cvFileName: clampString(data.cvFileName.trim(), FIELD_LIMITS.cvFileName),
    cvLink: clampString(normalizeSafeUrl(data.cvLink), FIELD_LIMITS.cvLink),
    photoFileName: clampString(data.photoFileName.trim(), FIELD_LIMITS.photoFileName),
    photoLink: clampString(normalizeSafeUrl(data.photoLink), FIELD_LIMITS.photoLink),
    photoThumbnailDataUrl: clampString(data.photoThumbnailDataUrl, FIELD_LIMITS.photoThumbnailDataUrl),
    bio: clampString(data.bio.trim(), FIELD_LIMITS.bio),
    expertiseAreas: data.expertiseAreas.slice(0, 20),
    expertiseOther: clampString(data.expertiseOther.trim(), FIELD_LIMITS.expertiseOther),
    specificSubjects: clampString(data.specificSubjects.trim(), FIELD_LIMITS.specificSubjects),
    achievements: clampString(data.achievements.trim(), FIELD_LIMITS.achievements),
    specialisedIndustries: clampString(data.specialisedIndustries.trim(), FIELD_LIMITS.specialisedIndustries),
    sessionTypes: data.sessionTypes.slice(0, 20),
    sessionTypesOther: clampString(data.sessionTypesOther.trim(), FIELD_LIMITS.sessionTypesOther),
    menteeCategories: data.menteeCategories.slice(0, 12),
    excludedTopics: clampString(data.excludedTopics.trim(), FIELD_LIMITS.excludedTopics),
    meetingModes: data.meetingModes.slice(0, 6),
    meetingModeOther: clampString(data.meetingModeOther.trim(), FIELD_LIMITS.meetingModeOther),
    sessionDurations: data.sessionDurations.slice(0, 8),
    sessionDurationOther: clampString(data.sessionDurationOther.trim(), FIELD_LIMITS.sessionDurationOther),
    bufferPeriodOther: clampString(data.bufferPeriodOther.trim(), FIELD_LIMITS.bufferPeriodOther),
    availableDays: data.availableDays.slice(0, 7),
    exactTimings: clampString(data.exactTimings.trim(), FIELD_LIMITS.exactTimings),
    preferredTimeSlots: data.preferredTimeSlots.slice(0, 10),
    preferredTimeSlotsOther: clampString(data.preferredTimeSlotsOther.trim(), FIELD_LIMITS.preferredTimeSlotsOther),
    timeZone: clampString(data.timeZone.trim(), FIELD_LIMITS.timeZone),
    timeZoneOther: clampString(data.timeZoneOther.trim(), FIELD_LIMITS.timeZoneOther),
    blackoutPeriods: clampString(data.blackoutPeriods.trim(), FIELD_LIMITS.blackoutPeriods),
    rescheduleNoticeOther: clampString(data.rescheduleNoticeOther.trim(), FIELD_LIMITS.rescheduleNoticeOther),
    mentorCancelNotice: clampString(data.mentorCancelNotice.trim(), FIELD_LIMITS.mentorCancelNotice),
    preferredFee: clampString(data.preferredFee.trim(), FIELD_LIMITS.preferredFee),
    fee15: clampString(data.fee15.trim(), FIELD_LIMITS.fee),
    fee30: clampString(data.fee30.trim(), FIELD_LIMITS.fee),
    fee45: clampString(data.fee45.trim(), FIELD_LIMITS.fee),
    fee60: clampString(data.fee60.trim(), FIELD_LIMITS.fee),
    fee90: clampString(data.fee90.trim(), FIELD_LIMITS.fee),
    commercialTerms: clampString(data.commercialTerms.trim(), FIELD_LIMITS.commercialTerms),
    displayConsents: data.displayConsents.slice(0, 14),
    additionalBackground: clampString(data.additionalBackground.trim(), FIELD_LIMITS.additionalBackground),
    programmeSuggestions: clampString(data.programmeSuggestions.trim(), FIELD_LIMITS.programmeSuggestions),
    additionalInfo: clampString(data.additionalInfo.trim(), FIELD_LIMITS.additionalInfo),
    declarationChecks: data.declarationChecks.slice(0, 6),
  };
}

export function isSectionComplete(sectionIndex: number, data: MentorFormData): boolean {
  const errs = validateSection(sectionIndex, data);
  if (Object.keys(errs).length > 0) return false;

  switch (sectionIndex) {
    case 5:
      return Boolean(
        data.rescheduleNotice ||
          data.mentorCancelNotice.trim() ||
          data.policy24HrComfort ||
          data.emergencyCoordination ||
          data.teamCancellationMgmt,
      );
    case 6:
      return Boolean(
        data.preferredFee.trim() ||
          data.fee15.trim() ||
          data.fee30.trim() ||
          data.fee45.trim() ||
          data.fee60.trim() ||
          data.fee90.trim() ||
          data.feesNegotiable ||
          data.paymentFacilitation ||
          data.gstRegistered,
      );
    case 7:
      return Boolean(
        data.profileVisibleBeforeBooking ||
          data.promotionalUsageConsent ||
          data.officialChannelComms,
      );
    case 8:
      return Boolean(
        data.additionalBackground.trim() ||
          data.programmeSuggestions.trim() ||
          data.additionalInfo.trim(),
      );
    default:
      return true;
  }
}

export function escapeCsvCell(value: unknown): string {
  const raw = Array.isArray(value) ? value.join('; ') : String(value ?? '');
  // Neutralize CSV formula injection (Excel/Sheets)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function applicationsToCsv(records: MentorApplicationRecord[]): string {
  const headers = [
    'Reference Code',
    'Status',
    'Submitted At',
    'Full Name',
    'Email',
    'WhatsApp',
    'Designation',
    'Organisation',
    'Location',
    'LinkedIn URL',
    'Years Experience',
    'Education',
    'Previous Organisations',
    'Bar Council Details',
    'Languages',
    'CV File',
    'CV Link',
    'Photo File',
    'Photo Link',
    'Bio',
    'Expertise Areas',
    'Expertise Other',
    'Specific Subjects',
    'Achievements',
    'Specialised Industries',
    'Session Types',
    'Session Types Other',
    'Mentee Categories',
    'Excluded Topics',
    'Multiple Sessions',
    'Share Resources',
    'Meeting Modes',
    'Session Durations',
    'Max Sessions/Day',
    'Sessions/Week',
    'Buffer Period',
    'Session Format',
    'Available Days',
    'Exact Timings',
    'Preferred Time Slots',
    'Time Zone',
    'Booking Notice',
    'Update Frequency',
    'Blackout Periods',
    'Schedule Preference',
    'Notification Channel',
    'Reschedule Notice',
    'Mentor Cancel Notice',
    '24h Policy Comfort',
    'Emergency Coordination',
    'Team Cancellation Mgmt',
    'Preferred Fee',
    'Fee 15m',
    'Fee 30m',
    'Fee 45m',
    'Fee 60m',
    'Fee 90m',
    'Fees Negotiable',
    'Payment Facilitation',
    'GST Registered',
    'Commercial Terms',
    'Display Consents',
    'Visible Before Booking',
    'Promo Consent',
    'Official Channels Only',
    'Additional Background',
    'Programme Suggestions',
    'Additional Info',
    'Admin Notes',
  ];

  const rows = records.map((r) => [
    r.referenceCode,
    r.status,
    r.submittedAtIso,
    r.fullName,
    r.email,
    r.whatsapp,
    r.designation,
    r.organisation,
    r.location,
    r.linkedinUrl,
    r.yearsExperience,
    r.education,
    r.previousOrganisations,
    r.barCouncilDetails,
    r.languages,
    r.cvFileName,
    r.cvLink,
    r.photoFileName,
    r.photoLink,
    r.bio,
    r.expertiseAreas,
    r.expertiseOther,
    r.specificSubjects,
    r.achievements,
    r.specialisedIndustries,
    r.sessionTypes,
    r.sessionTypesOther,
    r.menteeCategories,
    r.excludedTopics,
    r.multipleSessions,
    r.shareResources,
    r.meetingModes,
    r.sessionDurations,
    r.maxSessionsPerDay,
    r.sessionsPerWeek,
    r.bufferPeriod,
    r.sessionFormat,
    r.availableDays,
    r.exactTimings,
    r.preferredTimeSlots,
    r.timeZone === 'Other (Please specify)' ? r.timeZoneOther : r.timeZone,
    r.bookingNotice,
    r.availabilityUpdateFreq,
    r.blackoutPeriods,
    r.schedulePreference,
    r.notificationChannel,
    r.rescheduleNotice === 'Other' ? r.rescheduleNoticeOther : r.rescheduleNotice,
    r.mentorCancelNotice,
    r.policy24HrComfort,
    r.emergencyCoordination,
    r.teamCancellationMgmt,
    r.preferredFee,
    r.fee15,
    r.fee30,
    r.fee45,
    r.fee60,
    r.fee90,
    r.feesNegotiable,
    r.paymentFacilitation,
    r.gstRegistered,
    r.commercialTerms,
    r.displayConsents,
    r.profileVisibleBeforeBooking,
    r.promotionalUsageConsent,
    r.officialChannelComms,
    r.additionalBackground,
    r.programmeSuggestions,
    r.additionalInfo,
    r.adminNotes,
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
