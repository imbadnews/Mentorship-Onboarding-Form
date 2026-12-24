# Legally Lit — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: Every `mentorApplications` document contains sensitive PII (`email`, `whatsapp`, CV links, fee terms). Public users and non-admin signed-in users can NEVER `get`, `list`, `update`, or `delete` any mentor application or CV attachment.
2. **Public Create Integrity**: Prospective mentors submit applications without creating an account. Creation is permitted ONLY when:
   - Document ID matches `^[a-zA-Z0-9_-]{8,128}$`.
   - `status` is strictly `'pending'` and `adminNotes` is strictly `''` (no self-approval).
   - `finalConfirmation` is `true` and `declarationChecks.size() == 6`.
   - All required keys exist and NO extra/shadow keys exist (`hasOnly`).
   - Every string field has strict `.size()` bounds and every list field has bounded `.size()` and first-element type checks.
   - `submittedAt == request.time` and `updatedAt == request.time`.
3. **Atomic CV Attachment**: An optional PDF attachment in `/mentorApplications/{applicationId}/attachments/cv` may only be created if `attachmentId == 'cv'`, `mimeType == 'application/pdf'`, `sizeBytes <= 380000`, `dataUrl.size() <= 520000`, and parent application exists (via `existsAfter`).
4. **Admin Bootstrapping & Verified Email**: Admin access requires `request.auth != null && request.auth.token.email_verified == true` AND either matching the bootstrapped owner email (`saumyasrivv@gmail.com`) or existing in `/admins/{uid}`.
5. **Immutable Submission Facts**: On admin `update`, `referenceCode` and `submittedAt` remain strictly immutable, and `updatedAt == request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Fail)
1. **Self-Approval on Create**: `{ ...validApp, status: "approved" }` → DENIED.
2. **Shadow / Ghost Field Injection**: `{ ...validApp, isAdmin: true }` → DENIED (`hasOnly`).
3. **Spoofed Past Timestamp**: `{ ...validApp, submittedAt: "2020-01-01T00:00:00Z" }` → DENIED (`request.time`).
4. **Unconfirmed Declarations**: `{ ...validApp, finalConfirmation: false }` → DENIED.
5. **Blanket List Scraping by Anonymous User**: `getDocs(collection(db, "mentorApplications"))` → DENIED.
6. **Blanket List Scraping by Non-Admin Signed-In User**: authenticated as `attacker@example.com` → DENIED.
7. **Unverified Admin Email Spoof**: `token.email == "saumyasrivv@gmail.com"`, `email_verified == false` → DENIED.
8. **Poisoned Document ID**: doc ID of 200 chars or containing spaces/slashes → DENIED (`isValidId`).
9. **Oversized Bio / Denial-of-Wallet Payload**: `bio` length 50,000 chars → DENIED (`.size() <= 2500`).
10. **Unbounded Array Injection**: `expertiseAreas` with 50 items or first element as number → DENIED.
11. **Oversized CV / Wrong MIME Type**: `mimeType: "text/html"` or `sizeBytes: 5000000` → DENIED.
12. **Self-Assigned Admin Record**: non-admin attempting `setDoc(doc(db, "admins", uid), { role: "admin" })` → DENIED.
