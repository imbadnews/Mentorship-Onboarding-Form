import {
  GOOGLE_DRIVE_FOLDER_NAME,
  GOOGLE_SHEET_NAME,
} from '../constants/formOptions';
import type { MentorApplicationRecord } from '../types/mentor';

export interface DriveResource {
  id: string;
  name: string;
  webViewLink: string;
}

export interface SheetSetupInfo {
  folder: DriveResource;
  spreadsheet: DriveResource;
  sheetTitle: string;
}

export class WorkspaceAuthError extends Error {
  constructor(message = 'Your Google session expired. Please sign in again.') {
    super(message);
    this.name = 'WorkspaceAuthError';
  }
}

export const SHEET_HEADERS = [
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
  'CV Drive Link',
  'CV External Link',
  'CV File Name',
  'Photo Drive Link',
  'Photo External Link',
  'Photo File Name',
  'Bio (100-150 words)',
  'Areas of Expertise',
  'Expertise Other',
  'Specific Subjects / Skills',
  'Achievements & Publications',
  'Specialised Industries',
  'Session Types',
  'Session Types Other',
  'Mentee Categories',
  'Excluded Topics',
  'Multiple Sessions',
  'Share Resources',
  'Meeting Modes',
  'Meeting Mode Other',
  'Session Durations',
  'Session Duration Other',
  'Max Sessions / Day',
  'Sessions / Week',
  'Buffer Period',
  'Buffer Period Other',
  'Session Format',
  'Available Days',
  'Exact Timings',
  'Preferred Time Slots',
  'Time Slots Other',
  'Time Zone',
  'Booking Notice',
  'Availability Update Freq',
  'Blackout / Unavailable Periods',
  'Schedule Preference',
  'Notification Channel',
  'Reschedule Notice',
  'Mentor Cancel Notice',
  '24h Policy Comfort',
  'Emergency Coordination',
  'Team Cancellation Mgmt',
  'Preferred Fee',
  'Fee 15 Min',
  'Fee 30 Min',
  'Fee 45 Min',
  'Fee 60 Min',
  'Fee 90 Min',
  'Fees Negotiable',
  'Payment Facilitation',
  'GST Registered',
  'Commercial Terms',
  'Website Display Consents',
  'Visible Before Booking',
  'Promotional Usage Consent',
  'Official Channels Only',
  'Additional Background',
  'Programme Suggestions',
  'Additional Info',
  'Admin Notes',
] as const;

async function workspaceFetch(
  url: string,
  accessToken: string,
  init?: RequestInit,
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401) {
    throw new WorkspaceAuthError();
  }
  return res;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export async function findOrCreateDriveFolder(
  accessToken: string,
  folderName = GOOGLE_DRIVE_FOLDER_NAME,
): Promise<DriveResource> {
  const q = encodeURIComponent(
    `name = '${escapeDriveQueryValue(folderName)}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
  );
  const searchRes = await workspaceFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,webViewLink)&pageSize=5`,
    accessToken,
  );
  if (!searchRes.ok) {
    throw new Error('Could not search Google Drive folders.');
  }
  const searchData = (await searchRes.json()) as { files?: DriveResource[] };
  if (searchData.files && searchData.files.length > 0) {
    const found = searchData.files[0];
    return {
      id: found.id,
      name: found.name,
      webViewLink: found.webViewLink || `https://drive.google.com/drive/folders/${found.id}`,
    };
  }

  const createRes = await workspaceFetch(
    'https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink',
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    },
  );
  if (!createRes.ok) {
    throw new Error('Could not create the Google Drive folder.');
  }
  const created = (await createRes.json()) as DriveResource;
  return {
    id: created.id,
    name: created.name,
    webViewLink: created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
}

async function getPrimarySheetTitle(
  accessToken: string,
  spreadsheetId: string,
): Promise<string> {
  const metaRes = await workspaceFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    accessToken,
  );
  if (!metaRes.ok) {
    throw new Error('Could not read spreadsheet tab metadata.');
  }
  const meta = (await metaRes.json()) as {
    sheets?: { properties?: { title?: string } }[];
  };
  return meta.sheets?.[0]?.properties?.title || 'Sheet1';
}

export async function findOrCreateMentorshipSheet(
  accessToken: string,
  folderId: string,
  sheetName = GOOGLE_SHEET_NAME,
): Promise<{ spreadsheet: DriveResource; sheetTitle: string }> {
  const q = encodeURIComponent(
    `name = '${escapeDriveQueryValue(sheetName)}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`,
  );
  const searchRes = await workspaceFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,webViewLink)&pageSize=5`,
    accessToken,
  );
  if (!searchRes.ok) {
    throw new Error('Could not search Google Drive for the mentorship details sheet.');
  }
  const searchData = (await searchRes.json()) as { files?: DriveResource[] };

  let spreadsheet: DriveResource;
  let sheetTitle: string;

  if (searchData.files && searchData.files.length > 0) {
    const found = searchData.files[0];
    spreadsheet = {
      id: found.id,
      name: found.name,
      webViewLink:
        found.webViewLink || `https://docs.google.com/spreadsheets/d/${found.id}/edit`,
    };
    sheetTitle = await getPrimarySheetTitle(accessToken, spreadsheet.id);
  } else {
    const createRes = await workspaceFetch(
      'https://sheets.googleapis.com/v4/spreadsheets',
      accessToken,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          properties: { title: sheetName },
          sheets: [{ properties: { title: 'Mentors' } }],
        }),
      },
    );
    if (!createRes.ok) {
      throw new Error('Could not create the mentorship details Google Sheet.');
    }
    const created = (await createRes.json()) as {
      spreadsheetId: string;
      spreadsheetUrl: string;
    };
    spreadsheet = {
      id: created.spreadsheetId,
      name: sheetName,
      webViewLink:
        created.spreadsheetUrl ||
        `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`,
    };
    sheetTitle = 'Mentors';

    // Move spreadsheet neatly inside the Drive folder
    await workspaceFetch(
      `https://www.googleapis.com/drive/v3/files/${spreadsheet.id}?addParents=${encodeURIComponent(folderId)}&fields=id`,
      accessToken,
      { method: 'PATCH' },
    );
  }

  // Ensure header row is initialized if empty
  const headerRange = encodeURIComponent(`${sheetTitle}!A1:A1`);
  const checkRes = await workspaceFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheet.id}/values/${headerRange}`,
    accessToken,
  );
  if (checkRes.ok) {
    const checkData = (await checkRes.json()) as { values?: string[][] };
    if (!checkData.values || checkData.values.length === 0) {
      const writeRange = encodeURIComponent(`${sheetTitle}!A1`);
      await workspaceFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheet.id}/values/${writeRange}?valueInputOption=RAW`,
        accessToken,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: [Array.from(SHEET_HEADERS)] }),
        },
      );
    }
  }

  return { spreadsheet, sheetTitle };
}

export async function setupMentorshipWorkspace(accessToken: string): Promise<SheetSetupInfo> {
  const folder = await findOrCreateDriveFolder(accessToken, GOOGLE_DRIVE_FOLDER_NAME);
  const { spreadsheet, sheetTitle } = await findOrCreateMentorshipSheet(
    accessToken,
    folder.id,
    GOOGLE_SHEET_NAME,
  );
  return { folder, spreadsheet, sheetTitle };
}

function dataUrlToBlob(dataUrl: string, fallbackMime: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:([^;]+);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : fallbackMime;
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export async function uploadDataUrlToDrive(
  accessToken: string,
  folderId: string,
  fileName: string,
  dataUrl: string,
  fallbackMime: string,
): Promise<DriveResource> {
  const blob = dataUrlToBlob(dataUrl, fallbackMime);
  const metadata = {
    name: fileName,
    parents: [folderId],
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' }),
  );
  form.append('file', blob);

  const res = await workspaceFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    accessToken,
    {
      method: 'POST',
      body: form,
    },
  );
  if (!res.ok) {
    throw new Error(`Could not upload "${fileName}" to Google Drive.`);
  }
  const uploaded = (await res.json()) as DriveResource;
  return {
    id: uploaded.id,
    name: uploaded.name,
    webViewLink: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
  };
}

export async function fetchExistingReferenceCodes(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
): Promise<Set<string>> {
  const range = encodeURIComponent(`${sheetTitle}!A2:A`);
  const res = await workspaceFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}`,
    accessToken,
  );
  if (!res.ok) {
    return new Set();
  }
  const data = (await res.json()) as { values?: string[][] };
  const codes = new Set<string>();
  for (const row of data.values || []) {
    if (row[0]) codes.add(row[0].trim());
  }
  return codes;
}

export function buildSheetRow(
  record: MentorApplicationRecord,
  cvDriveLink: string,
  photoDriveLink: string,
): string[] {
  const join = (arr?: string[]) => (arr && arr.length > 0 ? arr.join('; ') : '');
  const timeZoneText =
    record.timeZone === 'Other (Please specify)' ? record.timeZoneOther : record.timeZone;
  const rescheduleText =
    record.rescheduleNotice === 'Other'
      ? record.rescheduleNoticeOther
      : record.rescheduleNotice;

  return [
    record.referenceCode,
    record.status,
    record.submittedAtIso,
    record.fullName,
    record.email,
    record.whatsapp,
    record.designation,
    record.organisation,
    record.location,
    record.linkedinUrl,
    record.yearsExperience,
    record.education,
    record.previousOrganisations,
    record.barCouncilDetails,
    record.languages,
    cvDriveLink,
    record.cvLink,
    record.cvFileName,
    photoDriveLink,
    record.photoLink,
    record.photoFileName,
    record.bio,
    join(record.expertiseAreas),
    record.expertiseOther,
    record.specificSubjects,
    record.achievements,
    record.specialisedIndustries,
    join(record.sessionTypes),
    record.sessionTypesOther,
    join(record.menteeCategories),
    record.excludedTopics,
    record.multipleSessions,
    record.shareResources,
    join(record.meetingModes),
    record.meetingModeOther,
    join(record.sessionDurations),
    record.sessionDurationOther,
    record.maxSessionsPerDay,
    record.sessionsPerWeek,
    record.bufferPeriod,
    record.bufferPeriodOther,
    record.sessionFormat,
    join(record.availableDays),
    record.exactTimings,
    join(record.preferredTimeSlots),
    record.preferredTimeSlotsOther,
    timeZoneText,
    record.bookingNotice,
    record.availabilityUpdateFreq,
    record.blackoutPeriods,
    record.schedulePreference,
    record.notificationChannel,
    rescheduleText,
    record.mentorCancelNotice,
    record.policy24HrComfort,
    record.emergencyCoordination,
    record.teamCancellationMgmt,
    record.preferredFee,
    record.fee15,
    record.fee30,
    record.fee45,
    record.fee60,
    record.fee90,
    record.feesNegotiable,
    record.paymentFacilitation,
    record.gstRegistered,
    record.commercialTerms,
    join(record.displayConsents),
    record.profileVisibleBeforeBooking,
    record.promotionalUsageConsent,
    record.officialChannelComms,
    record.additionalBackground,
    record.programmeSuggestions,
    record.additionalInfo,
    record.adminNotes,
  ];
}

export async function appendRowsToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  rows: string[][],
): Promise<void> {
  if (rows.length === 0) return;
  const range = encodeURIComponent(`${sheetTitle}!A1`);
  const res = await workspaceFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: rows }),
    },
  );
  if (!res.ok) {
    throw new Error('Could not append mentor rows to the mentorship details Google Sheet.');
  }
}

export function safeDriveFileName(referenceCode: string, fullName: string, kind: 'CV' | 'Photo', ext: string): string {
  const cleanName = fullName
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'Mentor';
  return `${referenceCode}_${cleanName}_${kind}.${ext}`;
}
