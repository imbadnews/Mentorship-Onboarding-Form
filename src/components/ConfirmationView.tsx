import { motion } from 'framer-motion';
import { Check, Copy, Download, Printer } from 'lucide-react';
import { useState } from 'react';
import type { MentorFormData } from '../types/mentor';

interface ConfirmationViewProps {
  referenceCode: string;
  submittedAtIso: string;
  submittedData: MentorFormData;
  onBackHome: () => void;
  onStartAnother: () => void;
}

export function ConfirmationView({
  referenceCode,
  submittedAtIso,
  submittedData,
  onBackHome,
  onStartAnother,
}: ConfirmationViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referenceCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleDownloadJson = () => {
    const payload = {
      referenceCode,
      submittedAt: submittedAtIso,
      ...submittedData,
      photoThumbnailDataUrl: submittedData.photoThumbnailDataUrl ? '[included in submission]' : '',
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `legally-lit-mentor-${referenceCode.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(submittedAtIso));

  const isPreview = referenceCode === 'LL-2026-REVIEW';

  return (
    <main className="flex-1 bg-[#F9F8F6] py-12 sm:py-20 px-5 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-3xl mx-auto bg-white border border-zinc-200 overflow-hidden"
      >
        <div className="h-[4px] w-full flame-accent-line" aria-hidden="true" />
        <div className="p-8 sm:p-12 space-y-8">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="inline-flex items-center justify-center w-11 h-11 bg-[#DCFCE7] text-[#14532D]">
                <Check className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
              </div>
              <img
                src="/assets/legally-lit-logo-transparent.png"
                alt="Legally Lit"
                className="h-11 w-auto object-contain shrink-0"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#AE0A09]">
                {isPreview ? 'Preview Receipt · No Data Uploaded' : 'Application Received'}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A0A0C] leading-tight">
                Thank you for joining the Legally Lit Mentorship Network.
              </h1>
            </div>
          </div>

          <p className="text-sm sm:text-[15px] text-zinc-600 leading-relaxed">
            {isPreview
              ? 'This is a local preview of the confirmation screen shown after submission. Because review mode is active, no answers or files were uploaded or saved.'
              : 'Your onboarding profile has been saved securely for review by the Legally Lit team. Submitting this form does not automatically confirm onboarding; our team will reach out via your preferred channel once your application is reviewed.'}
          </p>

          {/* Reference Code Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-[#F9F8F6] border border-zinc-200">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-zinc-500">
                Reference Code
              </p>
              <p className="font-mono text-xl font-medium text-[#0A0A0C] tabular-nums mt-0.5">
                {referenceCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white border border-zinc-300 text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors cursor-pointer ll-focus no-print"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          {/* Summary Grid */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 pt-2 border-t border-zinc-200 text-sm">
            <div className="pt-4">
              <dt className="text-xs text-zinc-500">Full Name</dt>
              <dd className="font-medium text-[#0A0A0C] mt-0.5">{submittedData.fullName}</dd>
            </div>
            <div className="pt-4">
              <dt className="text-xs text-zinc-500">Submitted On</dt>
              <dd className="font-medium text-[#0A0A0C] mt-0.5 tabular-nums">{formattedDate}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Designation &amp; Organisation</dt>
              <dd className="font-medium text-[#0A0A0C] mt-0.5">
                {submittedData.designation} · {submittedData.organisation}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Professional Email</dt>
              <dd className="font-medium text-[#0A0A0C] mt-0.5 break-all">
                {submittedData.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Areas of Expertise</dt>
              <dd className="text-zinc-700 mt-0.5 leading-relaxed">
                {submittedData.expertiseAreas.join(' · ') || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Available Days</dt>
              <dd className="text-zinc-700 mt-0.5 leading-relaxed">
                {submittedData.availableDays.join(', ') || '—'}
              </dd>
            </div>
          </dl>

          <div className="pt-6 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-4 no-print">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-zinc-300 bg-white text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors cursor-pointer ll-focus"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-zinc-300 bg-white text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors cursor-pointer ll-focus"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Copy</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onStartAnother}
                className="px-4 py-2 text-xs font-medium text-zinc-600 hover:text-[#0A0A0C] cursor-pointer ll-focus"
              >
                Submit Another
              </button>
              <button
                type="button"
                onClick={onBackHome}
                className="px-5 py-2.5 text-sm font-medium bg-[#0A0A0C] text-white hover:bg-[#AE0A09] transition-colors cursor-pointer ll-focus"
              >
                Back to Overview
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </main>
  );
}
