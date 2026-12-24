import { FileText, Image as ImageIcon, Link2, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { compressPortraitPhoto, formatBytes, readCvPdf } from '../utils/fileHelpers';
import type { CvAttachmentDraft } from '../types/mentor';
import { TextInput } from './FormPrimitives';

interface CvUploadFieldProps {
  fileName: string;
  cvLink: string;
  attachment: CvAttachmentDraft | null;
  error?: string;
  onChange: (payload: {
    fileName: string;
    cvLink: string;
    attachment: CvAttachmentDraft | null;
  }) => void;
}

export function CvUploadField({
  fileName,
  cvLink,
  attachment,
  error,
  onChange,
}: CvUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [localError, setLocalError] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLocalError('');
    setStatusMessage('');
    setBusy(true);
    try {
      const result = await readCvPdf(file);
      if (result.tooLargeForDirectStorage) {
        setStatusMessage(
          `Selected "${result.fileName}" (${formatBytes(result.sizeBytes)}). Because it exceeds 380 KB for free database storage, please also paste a shareable Google Drive, Dropbox, or OneDrive link below.`,
        );
        onChange({ fileName: result.fileName, cvLink, attachment: null });
      } else {
        setStatusMessage(
          `Ready to attach "${result.fileName}" (${formatBytes(result.sizeBytes)}) securely with your application.`,
        );
        onChange({ fileName: result.fileName, cvLink, attachment: result.attachment });
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to process PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div
        className={`border border-dashed p-5 transition-colors bg-[#F9F8F6] ${
          localError || error ? 'border-[#AE0A09]' : 'border-zinc-300 hover:border-zinc-500'
        }`}
      >
        <input
          ref={inputRef}
          id="cv-file-input"
          type="file"
          accept=".pdf,application/pdf"
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />

        {fileName ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 shrink-0 bg-white border border-zinc-200 flex items-center justify-center text-[#AE0A09]">
                <FileText className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#0A0A0C] truncate">{fileName}</p>
                <p className="text-xs text-zinc-500">
                  {attachment
                    ? `PDF attached · ${formatBytes(attachment.sizeBytes)}`
                    : 'Metadata saved — add shareable link below for large files'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-medium border border-zinc-300 bg-white text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors cursor-pointer ll-focus"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange({ fileName: '', cvLink, attachment: null });
                  setStatusMessage('');
                  setLocalError('');
                  if (inputRef.current) inputRef.current.value = '';
                }}
                aria-label="Remove uploaded CV"
                className="p-2 text-zinc-500 hover:text-[#AE0A09] transition-colors cursor-pointer ll-focus"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Upload className="w-5 h-5 text-zinc-500 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-[#0A0A0C]">
                  {busy ? 'Reading PDF…' : 'Upload CV or Professional Profile (PDF)'}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Files up to 380 KB attach directly. For larger PDFs, paste a shareable Drive/Dropbox link below.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="px-4 py-2 text-xs font-medium bg-white border border-zinc-300 text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors whitespace-nowrap shrink-0 cursor-pointer ll-focus disabled:opacity-50"
            >
              Choose PDF
            </button>
          </div>
        )}
      </div>

      {statusMessage && <p className="text-xs text-zinc-600 leading-relaxed">{statusMessage}</p>}
      {localError && <p role="alert" className="text-xs font-medium text-[#AE0A09]">{localError}</p>}

      <div className="flex items-center gap-2 pt-1">
        <Link2 className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
        <TextInput
          id="cv-link-input"
          type="url"
          value={cvLink}
          hasError={Boolean(error)}
          onChange={(e) => onChange({ fileName, cvLink: e.target.value, attachment })}
          placeholder="Or paste shareable CV link (Google Drive, Dropbox, OneDrive)"
        />
      </div>
    </div>
  );
}

interface PhotoUploadFieldProps {
  fileName: string;
  photoLink: string;
  thumbnailDataUrl: string;
  error?: string;
  onChange: (payload: {
    fileName: string;
    photoLink: string;
    thumbnailDataUrl: string;
  }) => void;
}

export function PhotoUploadField({
  fileName,
  photoLink,
  thumbnailDataUrl,
  error,
  onChange,
}: PhotoUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [infoMsg, setInfoMsg] = useState('');
  const [localError, setLocalError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLocalError('');
    setInfoMsg('');
    setBusy(true);
    try {
      const result = await compressPortraitPhoto(file);
      setInfoMsg(
        `Optimized preview stored (${formatBytes(result.compressedBytes)} from ${formatBytes(result.originalBytes)}).`,
      );
      onChange({
        fileName: result.fileName,
        photoLink,
        thumbnailDataUrl: result.dataUrl,
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div
        className={`border border-dashed p-5 transition-colors bg-[#F9F8F6] ${
          localError || error ? 'border-[#AE0A09]' : 'border-zinc-300 hover:border-zinc-500'
        }`}
      >
        <input
          ref={inputRef}
          id="photo-file-input"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />

        {thumbnailDataUrl ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <img
                src={thumbnailDataUrl}
                alt="Uploaded mentor portrait preview"
                className="w-16 h-16 object-cover border border-zinc-200 bg-white shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#0A0A0C] truncate">
                  {fileName || 'Portrait uploaded'}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {infoMsg || 'Optimized portrait ready for your mentor profile.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="px-3 py-1.5 text-xs font-medium border border-zinc-300 bg-white text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors cursor-pointer ll-focus"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange({ fileName: '', photoLink, thumbnailDataUrl: '' });
                  setInfoMsg('');
                  setLocalError('');
                  if (inputRef.current) inputRef.current.value = '';
                }}
                aria-label="Remove uploaded photograph"
                className="p-2 text-zinc-500 hover:text-[#AE0A09] transition-colors cursor-pointer ll-focus"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ImageIcon className="w-5 h-5 text-zinc-500 mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-[#0A0A0C]">
                  {busy ? 'Optimizing photograph…' : 'Upload Professional Headshot (JPG, PNG, WebP)'}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Automatically optimized for fast review. You can also share a high-res Drive link below.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="px-4 py-2 text-xs font-medium bg-white border border-zinc-300 text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors whitespace-nowrap shrink-0 cursor-pointer ll-focus disabled:opacity-50"
            >
              Choose Photo
            </button>
          </div>
        )}
      </div>

      {localError && <p role="alert" className="text-xs font-medium text-[#AE0A09]">{localError}</p>}

      <div className="flex items-center gap-2 pt-1">
        <Link2 className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
        <TextInput
          id="photo-link-input"
          type="url"
          value={photoLink}
          hasError={Boolean(error)}
          onChange={(e) => onChange({ fileName, photoLink: e.target.value, thumbnailDataUrl })}
          placeholder="Optional link to high-resolution original photo"
        />
      </div>
    </div>
  );
}
