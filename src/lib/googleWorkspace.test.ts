import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_FORM_DATA } from '../constants/formOptions';
import type { MentorApplicationRecord } from '../types/mentor';
import { buildSheetRow, safeDriveFileName, SHEET_HEADERS } from './googleWorkspace';

test('buildSheetRow matches SHEET_HEADERS length and includes Drive links', () => {
  const sample: MentorApplicationRecord = {
    ...INITIAL_FORM_DATA,
    id: 'app_test12345',
    referenceCode: 'LL-2026-AB12CD',
    status: 'pending',
    adminNotes: '',
    fullName: 'Adv. Priya Nair',
    email: 'priya@firm.in',
    expertiseAreas: ['Corporate Law', 'Arbitration'],
    timeZone: 'Other (Please specify)',
    timeZoneOther: 'GMT+0 (London)',
    rescheduleNotice: 'Other',
    rescheduleNoticeOther: '36 Hours',
    submittedAtIso: '2026-12-24T10:00:00.000Z',
    updatedAtIso: '2026-12-24T10:00:00.000Z',
  };

  const row = buildSheetRow(
    sample,
    'https://drive.google.com/file/d/cv123/view',
    'https://drive.google.com/file/d/photo456/view',
  );

  assert.equal(row.length, SHEET_HEADERS.length);
  assert.equal(row[0], 'LL-2026-AB12CD');
  assert.equal(row[SHEET_HEADERS.indexOf('CV Drive Link')], 'https://drive.google.com/file/d/cv123/view');
  assert.equal(row[SHEET_HEADERS.indexOf('Photo Drive Link')], 'https://drive.google.com/file/d/photo456/view');
  assert.equal(row[SHEET_HEADERS.indexOf('Time Zone')], 'GMT+0 (London)');
  assert.equal(row[SHEET_HEADERS.indexOf('Reschedule Notice')], '36 Hours');
});

test('safeDriveFileName sanitizes special characters cleanly', () => {
  assert.equal(
    safeDriveFileName('LL-2026-AB12CD', 'Adv. Priya / Nair!', 'CV', 'pdf'),
    'LL-2026-AB12CD_Adv_Priya_Nair_CV.pdf',
  );
  assert.equal(
    safeDriveFileName('LL-2026-XY98ZW', '   ', 'Photo', 'jpg'),
    'LL-2026-XY98ZW_Mentor_Photo.jpg',
  );
});
