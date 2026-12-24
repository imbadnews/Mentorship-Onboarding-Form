import type { AppView } from '../types/mentor';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, sectionId?: string) => void;
  hasSavedDraft: boolean;
}

export function Navbar({ activeView, onNavigate, hasSavedDraft }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-zinc-200/80 no-print">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand mark + wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer ll-focus"
          aria-label="Legally Lit Home"
        >
          <img
            src="/assets/legally-lit-mark-transparent.png"
            alt=""
            className="h-7 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <span className="font-sans text-[17px] font-bold tracking-tight text-[#0A0A0C]">
            Legally Lit
          </span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-600"
        >
          <button
            type="button"
            onClick={() => onNavigate('landing', 'programme')}
            className="hover:text-[#0A0A0C] transition-colors whitespace-nowrap shrink-0 cursor-pointer ll-focus"
          >
            Programme
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing', 'expertise')}
            className="hover:text-[#0A0A0C] transition-colors whitespace-nowrap shrink-0 cursor-pointer ll-focus"
          >
            Practice Areas
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing', 'process')}
            className="hover:text-[#0A0A0C] transition-colors whitespace-nowrap shrink-0 cursor-pointer ll-focus"
          >
            How It Works
          </button>
        </nav>

        {/* Zone 3: One primary action */}
        <div className="flex items-center shrink-0">
          {activeView === 'form' ? (
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="px-4 py-2 text-xs sm:text-sm font-medium border border-zinc-300 text-[#0A0A0C] hover:border-[#0A0A0C] transition-colors whitespace-nowrap shrink-0 cursor-pointer ll-focus"
            >
              Overview
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('form')}
              className="px-4 py-2 text-xs sm:text-sm font-medium bg-[#0A0A0C] text-white hover:bg-[#AE0A09] transition-colors whitespace-nowrap shrink-0 cursor-pointer ll-focus"
            >
              {hasSavedDraft ? 'Resume Application' : 'Apply as Mentor'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
