import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_FORM_DATA } from '../constants/formOptions';
import type { MentorApplicationRecord } from '../types/mentor';
import {
  buildAutoSyncPayload,
  isAutoSyncConfigured,
  sendToAutoSyncWebhook,
} from './autoSync';
import { SHEET_HEADERS } from './googleWorkspace';

const SAMPLE_RECORD: MentorApplicationRecord = {
  ...INITIAL_FORM_DATA,
  id: 'app_autosync_01',
  referenceCode: 'LL-2026-ZT44AB',
  status: 'pending',
  adminNotes: '',
  fullName: 'Adv. Kavya Rao',
  email: 'kavya.rao@firm.in',
  photoThumbnailDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
  submittedAtIso: '2026-12-24T12:00:00.000Z',
  updatedAtIso: '2026-12-24T12:00:00.000Z',
};

test('isAutoSyncConfigured accepts only valid Google Apps Script /exec URLs', () => {
  assert.equal(isAutoSyncConfigured(''), false);
  assert.equal(isAutoSyncConfigured('https://example.com/webhook'), false);
  assert.equal(
    isAutoSyncConfigured('https://script.google.com/macros/s/AKfycb123456/exec'),
    true,
  );
});

test('buildAutoSyncPayload matches SHEET_HEADERS and includes CV/photo attachments + Zoom/One-on-One', () => {
  const payload = buildAutoSyncPayload(SAMPLE_RECORD, {
    fileName: 'cv.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    dataUrl: 'data:application/pdf;base64,JVBERi0xLjQ=',
  });

  assert.equal(payload.referenceCode, 'LL-2026-ZT44AB');
  assert.equal(payload.row.length, SHEET_HEADERS.length);
  assert.equal(payload.row[SHEET_HEADERS.indexOf('Meeting Modes')], 'Zoom');
  assert.equal(payload.row[SHEET_HEADERS.indexOf('Session Format')], 'One-on-One Only');
  assert.equal(payload.cv?.fileName, 'LL-2026-ZT44AB_Adv_Kavya_Rao_CV.pdf');
  assert.equal(payload.photo?.fileName, 'LL-2026-ZT44AB_Adv_Kavya_Rao_Photo.png');
});

test('sendToAutoSyncWebhook skips when unconfigured and posts JSON text/plain when configured', async () => {
  const unconfigured = await sendToAutoSyncWebhook(SAMPLE_RECORD, null, '');
  assert.deepEqual(unconfigured, { sent: false, reason: 'unconfigured' });

  let capturedUrl = '';
  let capturedInit: RequestInit | undefined;
  const fakeFetch: typeof fetch = async (input, init) => {
    capturedUrl = String(input);
    capturedInit = init;
    return new Response(null, { status: 200 });
  };

  const url = 'https://script.google.com/macros/s/AKfycb999999/exec';
  const result = await sendToAutoSyncWebhook(SAMPLE_RECORD, null, url, fakeFetch);
  assert.deepEqual(result, { sent: true });
  assert.equal(capturedUrl, url);
  assert.equal(capturedInit?.method, 'POST');
  assert.equal(capturedInit?.mode, 'no-cors');
  assert.ok(String(capturedInit?.body).includes('LL-2026-ZT44AB'));
});
