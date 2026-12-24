import type { AppView } from '../types/mentor';

interface FooterProps {
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#0A0A0C] text-white mt-auto no-print">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15">
          <div className="md:col-span-5 space-y-5">
            <div className="inline-flex items-center bg-white px-4 py-2.5">
              <img
                src="/assets/legally-lit-logo.png"
                alt="Legally Lit"
                className="h-11 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <p className="font-serif italic text-xl text-zinc-200 max-w-sm leading-snug">
              Empowering legal careers through practical training.
            </p>
            <p className="text-sm text-zinc-400 max-w-md leading-relaxed">
              Connecting law students, graduates, and young legal professionals with experienced practitioners for personalised, one-on-one mentorship.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400">
              Mentorship Network
            </h3>
            <ul className="space-y-2.5 text-sm text-zinc-300">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('landing', 'programme')}
                  className="hover:text-white transition-colors cursor-pointer ll-focus"
                >
                  Programme Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('landing', 'expertise')}
                  className="hover:text-white transition-colors cursor-pointer ll-focus"
                >
                  Practice Areas
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('form')}
                  className="hover:text-white transition-colors cursor-pointer ll-focus"
                >
                  Mentor Registration Form
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-zinc-400">
              Confidentiality
            </h3>
            <p className="text-zinc-400 text-xs leading-relaxed">
              This invitation-only form is intended for shortlisted mentors. All submitted details are stored securely and reviewed exclusively by the Legally Lit team. Submitting this form does not automatically confirm onboarding.
            </p>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-400">
          <p>Legally Lit © 2026. All rights reserved.</p>
          <p>One-on-One Mentorship Programme</p>
        </div>
      </div>
    </footer>
  );
}
