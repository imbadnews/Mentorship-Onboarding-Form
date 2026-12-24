/**
 * Legally Lit — Automatic Mentor Onboarding Sync (Google Apps Script)
 *
 * Setup (one-time, ~2 minutes):
 * 1. Open your "mentorship details" Google Sheet (or create a new blank Sheet named "mentorship details").
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any sample code in Code.gs and paste this entire script.
 * 4. Click Deploy -> New deployment.
 * 5. Click the gear icon next to "Select type" -> choose "Web app".
 * 6. Set:
 *      - Execute as: Me (your Google account)
 *      - Who has access: Anyone
 * 7. Click Deploy -> Authorize access -> Copy the Web App URL (ends in /exec).
 * 8. Add that URL in Vercel -> Project Settings -> Environment Variables:
 *      Name:  VITE_GOOGLE_APPS_SCRIPT_URL
 *      Value: https://script.google.com/macros/s/.../exec
 * 9. Redeploy your Vercel site once. Every future mentor submission will now
 *    automatically save files to Google Drive and append a row to Google Sheets.
 */

var FOLDER_NAME = 'Legally Lit - Mentor Uploads';
var SHEET_NAME = 'mentorship details';
var TAB_NAME = 'Mentors';

function sanitizeCell(value) {
  var text = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    return "'" + text;
  }
  return text;
}

function getOrCreateFolder(name) {
  var folders = DriveApp.getFoldersByName(name);
  if (folders.hasNext()) {
    return folders.next();
  }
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
  var file = folder.createFile(blob);
  return file.getUrl();
}

function getOrInitSheet(headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('Please bind this script inside your "mentorship details" Google Sheet.');
  }
  var sheet = ss.getSheetByName(TAB_NAME) || ss.getSheets()[0];
  if (!sheet) {
    sheet = ss.insertSheet(TAB_NAME);
  }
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
    if (String(values[i][0]).trim() === String(refCode).trim()) {
      return true;
    }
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
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);

    var referenceCode = String(payload.referenceCode || '').trim();
    if (!referenceCode || !/^LL-[0-9]{4}-[A-Z0-9]{6}$/.test(referenceCode)) {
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

    var cvDriveLink = '';
    if (payload.cv && payload.cv.dataUrl && payload.cv.fileName) {
      cvDriveLink = saveDataUrlFile(
        folder,
        String(payload.cv.fileName),
        String(payload.cv.dataUrl),
        'application/pdf'
      );
    }

    var photoDriveLink = '';
    if (payload.photo && payload.photo.dataUrl && payload.photo.fileName) {
      photoDriveLink = saveDataUrlFile(
        folder,
        String(payload.photo.fileName),
        String(payload.photo.dataUrl),
        'image/jpeg'
      );
    }

    var row = Array.isArray(payload.row) ? payload.row.slice() : [];
    var headers = Array.isArray(payload.headers) ? payload.headers : [];
    var cvIndex = headers.indexOf('CV Drive Link');
    var photoIndex = headers.indexOf('Photo Drive Link');
    if (cvIndex >= 0 && cvDriveLink) {
      row[cvIndex] = cvDriveLink;
    }
    if (photoIndex >= 0 && photoDriveLink) {
      row[photoIndex] = photoDriveLink;
    }

    var safeRow = row.map(sanitizeCell);
    sheet.appendRow(safeRow);

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        referenceCode: referenceCode,
        cvDriveLink: cvDriveLink,
        photoDriveLink: photoDriveLink,
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err && err.message ? err.message : err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
