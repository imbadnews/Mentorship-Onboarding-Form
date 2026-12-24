import {
  GOOGLE_DRIVE_FOLDER_NAME,
  GOOGLE_SHEET_NAME,
} from '../constants/formOptions';
import type { CvAttachmentDraft, MentorApplicationRecord } from '../types/mentor';
import {
  buildSheetRow,
  safeDriveFileName,
  SHEET_HEADERS,
} from './googleWorkspace';

export interface AutoSyncAttachmentPayload {
  fileName: string;
  dataUrl: string;
}

export interface AutoSyncPayload {
  referenceCode: string;
  folderName: string;
  sheetName: string;
  headers: string[];
  row: string[];
  cv: AutoSyncAttachmentPayload | null;
  photo: AutoSyncAttachmentPayload | null;
}

export const AUTO_SYNC_WEBHOOK_URL = (
  import.meta.env?.VITE_GOOGLE_APPS_SCRIPT_URL ?? ''
).trim();

export function isAutoSyncConfigured(url = AUTO_SYNC_WEBHOOK_URL): boolean {
  const trimmed = url.trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec(\?.*)?$/i.test(trimmed);
}

export function buildAutoSyncPayload(
  record: MentorApplicationRecord,
  cvAttachment: CvAttachmentDraft | null,
): AutoSyncPayload {
  const photoDataUrl = record.photoThumbnailDataUrl || '';
  const photoMimeMatch = photoDataUrl.match(/^data:image\/(png|webp|jpe?g);base64,/i);
  const photoExt = photoMimeMatch
    ? photoMimeMatch[1].toLowerCase() === 'jpeg'
      ? 'jpg'
      : photoMimeMatch[1].toLowerCase()
    : 'jpg';

  return {
    referenceCode: record.referenceCode,
    folderName: GOOGLE_DRIVE_FOLDER_NAME,
    sheetName: GOOGLE_SHEET_NAME,
    headers: Array.from(SHEET_HEADERS),
    row: buildSheetRow(record, '', ''),
    cv: cvAttachment?.dataUrl
      ? {
          fileName: safeDriveFileName(record.referenceCode, record.fullName, 'CV', 'pdf'),
          dataUrl: cvAttachment.dataUrl,
        }
      : null,
    photo: photoDataUrl
      ? {
          fileName: safeDriveFileName(record.referenceCode, record.fullName, 'Photo', photoExt),
          dataUrl: photoDataUrl,
        }
      : null,
  };
}

export async function sendToAutoSyncWebhook(
  record: MentorApplicationRecord,
  cvAttachment: CvAttachmentDraft | null,
  webhookUrl = AUTO_SYNC_WEBHOOK_URL,
  fetchImpl: typeof fetch = fetch,
): Promise<{ sent: boolean; reason?: 'unconfigured' | 'network_error' }> {
  if (!isAutoSyncConfigured(webhookUrl)) {
    return { sent: false, reason: 'unconfigured' };
  }

  const payload = buildAutoSyncPayload(record, cvAttachment);
  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), 15000);

  try {
    // Use text/plain + no-cors so Google Apps Script receives the POST cleanly
    // without browser CORS preflight blocking anonymous mentor submissions.
    await fetchImpl(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    return { sent: true };
  } catch {
    return { sent: false, reason: 'network_error' };
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

export const APPS_SCRIPT_SOURCE = `var FOLDER_NAME = '${GOOGLE_DRIVE_FOLDER_NAME}';
var SHEET_NAME = '${GOOGLE_SHEET_NAME}';
var TAB_NAME = 'Mentors';

function sanitizeCell(value) {
  var text = value == null ? '' : String(value);
  if (/^[=+\\-@\\t\\r]/.test(text)) {
    return "'" + text;
  }
  return text;
}

function getOrCreateFolder(name) {
  var folders = DriveApp.getFoldersByName(name);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(name);
}

function saveDataUrlFile(folder, fileName, dataUrl, fallbackMime) {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  var parts = dataUrl.split(',');
  if (parts.length < 2) return '';
  var mimeMatch = parts[0].match(/data:([^;]+);base64/);
  var mimeType = mimeMatch ? mimeMatch[1] : fallbackMime;
  var bytes = Utilities.base64Decode(parts[1]);
  var blob = Utilities.newBlob(bytes, mimeType, fileName);
  return folder.createFile(blob).getUrl();
}

function getOrInitSheet(headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Bind this script inside your "${GOOGLE_SHEET_NAME}" Google Sheet.');
  var sheet = ss.getSheetByName(TAB_NAME) || ss.getSheets()[0];
  if (!sheet) sheet = ss.insertSheet(TAB_NAME);
  if (sheet.getLastRow() === 0 && headers && headers.length > 0) {
    sheet.appendRow(headers);
  }
  return sheet;
}

function referenceCodeExists(sheet, refCode) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2 || !refCode) return false;
  var values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === String(refCode).trim()) return true;
  }
  return false;
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, sheet: SHEET_NAME, folder: FOLDER_NAME })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var referenceCode = String(payload.referenceCode || '').trim();
    if (!/^LL-[0-9]{4}-[A-Z0-9]{6}$/.test(referenceCode)) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Invalid reference code.' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    var folder = getOrCreateFolder(payload.folderName || FOLDER_NAME);
    var sheet = getOrInitSheet(payload.headers || []);

    if (referenceCodeExists(sheet, referenceCode)) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: true, duplicate: true, referenceCode: referenceCode })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    var cvDriveLink = payload.cv && payload.cv.dataUrl
      ? saveDataUrlFile(folder, String(payload.cv.fileName), String(payload.cv.dataUrl), 'application/pdf')
      : '';
    var photoDriveLink = payload.photo && payload.photo.dataUrl
      ? saveDataUrlFile(folder, String(payload.photo.fileName), String(payload.photo.dataUrl), 'image/jpeg')
      : '';

    var row = Array.isArray(payload.row) ? payload.row.slice() : [];
    var headers = Array.isArray(payload.headers) ? payload.headers : [];
    var cvIndex = headers.indexOf('CV Drive Link');
    var photoIndex = headers.indexOf('Photo Drive Link');
    if (cvIndex >= 0 && cvDriveLink) row[cvIndex] = cvDriveLink;
    if (photoIndex >= 0 && photoDriveLink) row[photoIndex] = photoDriveLink;

    sheet.appendRow(row.map(sanitizeCell));

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true, referenceCode: referenceCode, cvDriveLink: cvDriveLink, photoDriveLink: photoDriveLink })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err && err.message ? err.message : err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}`;
