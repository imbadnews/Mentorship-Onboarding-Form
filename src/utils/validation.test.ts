import assert from 'node:assert/strict';
import test from 'node:test';
import { DECLARATIONS, INITIAL_FORM_DATA } from '../constants/formOptions';
import type { MentorApplicationRecord, MentorFormData } from '../types/mentor';
import {
  applicationsToCsv,
  countWords,
  escapeCsvCell,
  formatExactTimingsTemplate,
  generateApplicationId,
  generateReferenceCode,
  isSectionComplete,
  isValidOptionalWebUrl,
  normalizeSafeUrl,
  sanitizeFormDataForFirestore,
  validateAllSections,
  validateSection,
} from './validation';

function buildValidData(): MentorFormData {
  return {
    ...INITIAL_FORM_DATA,
    fullName: 'Adv. Arjun Mehta',
    email: 'arjun.mehta@chambers.in',
    whatsapp: '+91 98111 22334',
    designation: 'Partner',
    organisation: 'Mehta & Associates',
    location: 'New Delhi, India',
    linkedinUrl: 'linkedin.com/in/arjunmehta',
    yearsExperience: '9 years',
    education: 'B.A. LL.B. (Hons.), NLU Delhi',
    languages: 'English, Hindi',
    bio: 'Arjun Mehta is a corporate partner advising technology companies and founders on commercial contracts, fundraising, and cross-border governance matters across India and Singapore.',
    expertiseAreas: ['Corporate Law', 'Technology & AI Laws'],
    sessionTypes: ['Career Guidance & Career Roadmap', 'CV / Resume Review'],
    menteeCategories: ['Fourth-Year Law Students', 'Recent Law Graduates'],
    meetingModes: ['Google Meet'],
    sessionDurations: ['30 Minutes', '60 Minutes'],
    availableDays: ['Monday', 'Wednesday'],
    timeZone: 'IST (Indian Standard Time)',
    declarationChecks: [...DECLARATIONS],
    finalConfirmation: true,
  };
}

test('Section 1 validation blocks empty required fields and invalid email/URLs', () => {
  const errs = validateSection(0, {
    ...INITIAL_FORM_DATA,
    email: 'not-an-email',
    linkedinUrl: 'javascript:alert(1)',
  });
  assert.ok(errs.fullName);
  assert.ok(errs.email);
  assert.ok(errs.whatsapp);
  assert.ok(errs.linkedinUrl);
  assert.ok(errs.designation);
  assert.ok(errs.organisation);
});

test('Section 1 passes with valid required fields', () => {
  const errs = validateSection(0, buildValidData());
  assert.deepEqual(errs, {});
});

test('Section 2 requires bio length >= 20, expertise selection, and Other text when selected', () => {
  const data = {
    ...buildValidData(),
    bio: 'Too short',
    expertiseAreas: ['Other (Please specify)'],
    expertiseOther: '   ',
  };
  const errs = validateSection(1, data);
  assert.ok(errs.bio);
  assert.ok(errs.expertiseOther);
});

test('Section 10 requires all 6 declarations and final confirmation', () => {
  const errs = validateSection(9, {
    ...buildValidData(),
    declarationChecks: [DECLARATIONS[0]],
    finalConfirmation: false,
  });
  assert.ok(errs.declarationChecks);
  assert.ok(errs.finalConfirmation);
});

test('validateAllSections approves complete mentor data and reports first invalid step', () => {
  const good = validateAllSections(buildValidData());
  assert.equal(good.isValid, true);
  assert.equal(good.firstInvalidSection, null);

  const bad = validateAllSections({
    ...buildValidData(),
    availableDays: [],
  });
  assert.equal(bad.isValid, false);
  assert.equal(bad.firstInvalidSection, 4);
});

test('URL safety helpers normalize bare domains and reject javascript: URLs', () => {
  assert.equal(normalizeSafeUrl('linkedin.com/in/test'), 'https://linkedin.com/in/test');
  assert.equal(normalizeSafeUrl('javascript:alert(1)'), '');
  assert.equal(isValidOptionalWebUrl(''), true);
  assert.equal(isValidOptionalWebUrl('https://drive.google.com/file/d/123'), true);
  assert.equal(isValidOptionalWebUrl('javascript:void(0)'), false);
});

test('generateReferenceCode and generateApplicationId obey Firestore regex patterns', () => {
  const ref = generateReferenceCode(2026, () => 0.25);
  assert.match(ref, /^LL-2026-[A-Z0-9]{6}$/);
  const appId = generateApplicationId(() => 0.5);
  assert.match(appId, /^[a-zA-Z0-9_-]{8,128}$/);
});

test('countWords handles extra whitespace accurately', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   one   two\nthree  '), 3);
});

test('formatExactTimingsTemplate preserves existing day timings and adds new selected days', () => {
  const out = formatExactTimingsTemplate(
    ['Monday', 'Saturday'],
    'Monday: 5:00 PM – 8:00 PM',
  );
  assert.equal(out, 'Monday: 5:00 PM – 8:00 PM\nSaturday: 6:00 PM – 8:00 PM');
});

test('sanitizeFormDataForFirestore normalizes email and URL, enforces Zoom + One-on-One, and clamps strings', () => {
  const raw = buildValidData();
  raw.email = '  ARJUN.MEHTA@CHAMBERS.IN  ';
  raw.linkedinUrl = 'linkedin.com/in/arjunmehta';
  raw.bio = 'a'.repeat(4000);
  raw.meetingModes = ['Google Meet'];
  raw.meetingModeOther = 'Teams';
  raw.sessionFormat = 'Both';
  raw.notificationChannel = 'WhatsApp';
  raw.teamCancellationMgmt = 'Yes';
  raw.paymentFacilitation = 'Yes';
  const clean = sanitizeFormDataForFirestore(raw);
  assert.equal(clean.email, 'arjun.mehta@chambers.in');
  assert.equal(clean.linkedinUrl, 'https://linkedin.com/in/arjunmehta');
  assert.equal(clean.bio.length, 2500);
  assert.deepEqual(clean.meetingModes, ['Zoom']);
  assert.equal(clean.meetingModeOther, '');
  assert.equal(clean.sessionFormat, 'One-on-One Only');
  assert.equal(clean.notificationChannel, '');
  assert.equal(clean.teamCancellationMgmt, '');
  assert.equal(clean.paymentFacilitation, '');
});

test('Section 4 passes without meetingModes because sessions are Zoom only', () => {
  const errs = validateSection(3, {
    ...buildValidData(),
    meetingModes: [],
    sessionDurations: ['30 Minutes'],
  });
  assert.deepEqual(errs, {});
});

test('isSectionComplete distinguishes filled vs untouched optional sections', () => {
  assert.equal(isSectionComplete(0, buildValidData()), true);
  assert.equal(isSectionComplete(8, buildValidData()), false);
  assert.equal(
    isSectionComplete(8, { ...buildValidData(), programmeSuggestions: 'Add monthly AMAs.' }),
    true,
  );
});

test('escapeCsvCell neutralizes spreadsheet formula injection and applicationsToCsv quotes cells', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(escapeCsvCell('Corporate "Law"'), `"Corporate ""Law"""`);
  const record: MentorApplicationRecord = {
    ...buildValidData(),
    id: 'app_1234567890',
    referenceCode: 'LL-2026-ABCDEF',
    status: 'pending',
    adminNotes: '',
    submittedAtIso: '2026-12-24T00:00:00.000Z',
    updatedAtIso: '2026-12-24T00:00:00.000Z',
  };
  const csv = applicationsToCsv([record]);
  assert.ok(csv.includes('"LL-2026-ABCDEF"'));
  assert.ok(csv.includes('"Adv. Arjun Mehta"'));
});
