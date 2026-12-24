import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { EXPERTISE_AREAS } from '../constants/formOptions';

interface LandingViewProps {
  hasSavedDraft: boolean;
  savedSectionLabel?: string;
  onStartForm: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

const PROGRAMME_PILLARS = [
  {
    index: '01',
    title: 'Personalised Career Guidance',
    description:
      'Connect directly with law students, graduates, and young practitioners seeking tailored roadmaps across law firms, chambers, and in-house teams.',
  },
  {
    index: '02',
    title: 'Practical Legal Insights',
    description:
      'Share real-world perspectives on contract drafting, CV positioning, interviews, moot courts, research papers, and practice-area transitions.',
  },
  {
    index: '03',
    title: 'Structured Booking Coordination',
    description:
      'Set your own hours, buffers, session durations, and fee structure. The Legally Lit team handles scheduling, rescheduling, and student inquiries.',
  },
  {
    index: '04',
    title: 'Full Profile & Privacy Control',
    description:
      'Choose exactly which professional details appear publicly on your mentor profile while keeping personal contact channels strictly confidential.',
  },
];

const ONBOARDING_STEPS = [
  {
    step: '01',
    title: 'Complete Onboarding Profile',
    description:
      'Walk through 10 guided sections covering your background, expertise, mentorship services, scheduling preferences, and consent.',
  },
  {
    step: '02',
    title: 'Editorial Team Review',
    description:
      'Our team reviews your submission, prepares your approved profile page, and confirms mutually agreed booking and payout terms.',
  },
  {
    step: '03',
    title: 'Begin Mentoring Sessions',
    description:
      'Receive organised weekly or monthly schedules and conduct focused one-on-one sessions via Google Meet, Zoom, or Microsoft Teams.',
  },
];

export function LandingView({
  hasSavedDraft,
  savedSectionLabel,
  onStartForm,
}: LandingViewProps) {
  return (
    <main className="flex-1 bg-white">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 lg:pt-16 pb-12 sm:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            className="lg:col-span-6 flex flex-col justify-between space-y-8"
          >
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <img
                  src="/assets/legally-lit-logo-transparent.png"
                  alt="Legally Lit"
                  className="h-16 sm:h-[76px] w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="space-y-4">
                <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#AE0A09]">
                  One-on-One Mentorship Programme · 2026
                </p>
                <h1 className="font-serif text-[clamp(2.5rem,4.4vw,3.9rem)] font-semibold leading-[1.06] tracking-tight text-[#0A0A0C] text-balance">
                  Guide the next generation of legal minds.
                </h1>
                <p className="text-base sm:text-[17px] text-zinc-600 leading-relaxed max-w-xl">
                  We are pleased to welcome experienced practitioners and industry experts to our Mentor Onboarding &amp; Registration Portal. Share your background, practice expertise, and availability so we can craft your profile and coordinate sessions effortlessly.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={onStartForm}
                  className="group inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-medium bg-[#0A0A0C] text-white hover:bg-[#AE0A09] transition-colors duration-200 cursor-pointer ll-focus"
                >
                  <span>
                    {hasSavedDraft ? 'Continue Saved Application' : 'Begin Mentor Application'}
                  </span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </button>
                {hasSavedDraft && savedSectionLabel && (
                  <span className="text-xs text-zinc-500">
                    Draft saved at {savedSectionLabel}
                  </span>
                )}
              </div>
            </div>

            <div className="pt-6 border-t border-zinc-200 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-500">
              <span>Legally Lit © 2026</span>
              <span aria-hidden="true">·</span>
              <span>Progress saves automatically</span>
              <span aria-hidden="true">·</span>
              <span>Invitation-only mentor onboarding</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: EASE }}
            className="lg:col-span-6 relative min-h-[300px] sm:min-h-[380px] lg:min-h-0"
          >
            <div className="relative h-full w-full overflow-hidden bg-[#F4F3F0] border border-zinc-200">
              <img
                src="/src/assets/images/hero_legal_mentorship_1798124852587.jpg"
                alt="Senior legal practitioner mentoring a young law graduate in a sunlit law chambers"
                className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/45 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-6 text-white">
                <p className="font-serif italic text-lg sm:text-xl leading-snug max-w-md">
                  “Empowering legal careers through practical training.”
                </p>
              </div>
            </div>
            <div className="h-[3px] w-full flame-accent-line" aria-hidden="true" />
          </motion.div>
        </div>

        {/* Full-width 4-column Facts Strip */}
        <div className="mt-12 sm:mt-16 pt-8 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A0A0C] tabular-nums">
              10
            </p>
            <p className="text-xs text-zinc-500 mt-1">Structured Onboarding Sections</p>
          </div>
          <div>
            <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A0A0C] tabular-nums">
              18
            </p>
            <p className="text-xs text-zinc-500 mt-1">Legal Practice &amp; Advisory Areas</p>
          </div>
          <div>
            <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A0A0C] tabular-nums">
              10–12 min
            </p>
            <p className="text-xs text-zinc-500 mt-1">Estimated Completion Time</p>
          </div>
          <div>
            <p className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A0A0C] tabular-nums">
              100%
            </p>
            <p className="text-xs text-zinc-500 mt-1">Confidential Team Review</p>
          </div>
        </div>
      </section>

      {/* Programme Overview Section */}
      <section id="programme" className="bg-[#F9F8F6] border-y border-zinc-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#AE0A09]">
                About the Programme
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A0A0C] leading-tight text-balance">
                Thoughtful mentorship, coordinated end-to-end.
              </h2>
              <p className="text-sm sm:text-[15px] text-zinc-600 leading-relaxed max-w-md">
                This registration form helps us understand your professional background, areas of specialisation, mentorship style, availability, and commercial terms so every session is well-matched and seamless for both mentor and mentee.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
              {PROGRAMME_PILLARS.map((pillar) => (
                <div key={pillar.index} className="pt-5 border-t border-zinc-300/80 space-y-2.5">
                  <span className="font-mono text-xs text-[#AE0A09] tabular-nums">
                    {pillar.index}
                  </span>
                  <h3 className="font-serif text-2xl font-semibold text-[#0A0A0C] leading-snug">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Editorial Library Banner */}
          <div className="mt-14 sm:mt-20 overflow-hidden border border-zinc-200 bg-white">
            <img
              src="/src/assets/images/programme_library_banner_1798124855805.jpg"
              alt="Contemporary legal study desk with fountain pen, open notebook, and warm brass lamp"
              className="w-full h-[220px] sm:h-[320px] lg:h-[360px] object-cover object-center"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </section>

      {/* Practice Areas Index */}
      <section id="expertise" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
        <div className="max-w-2xl space-y-3 mb-12">
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#AE0A09]">
            Mentorship Focus Areas
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A0A0C] leading-tight">
            Across corporate practice, litigation, policy, and academia.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-zinc-200">
          {EXPERTISE_AREAS.filter((area) => !area.startsWith('Other')).map((area, idx) => (
            <div
              key={area}
              className="flex items-baseline gap-3.5 py-4 pr-6 border-b border-zinc-200"
            >
              <span className="font-mono text-[11px] text-zinc-400 tabular-nums w-6 shrink-0">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="text-sm sm:text-[15px] text-[#0A0A0C] font-medium">
                {area}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Onboarding Steps & Final CTA */}
      <section id="process" className="bg-[#F9F8F6] border-t border-zinc-200">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#AE0A09]">
                How Onboarding Works
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0A0A0C] leading-tight">
                Three steps from registration to your first session.
              </h2>
            </div>
            <button
              type="button"
              onClick={onStartForm}
              className="group inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-medium bg-[#0A0A0C] text-white hover:bg-[#AE0A09] transition-colors duration-200 self-start lg:self-auto whitespace-nowrap shrink-0 cursor-pointer ll-focus"
            >
              <span>{hasSavedDraft ? 'Resume Application' : 'Start Onboarding Form'}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {ONBOARDING_STEPS.map((item) => (
              <div key={item.step} className="space-y-3 pt-6 border-t border-zinc-300">
                <span className="font-mono text-xs text-[#AE0A09] tabular-nums">
                  Step {item.step}
                </span>
                <h3 className="font-serif text-2xl font-semibold text-[#0A0A0C]">
                  {item.title}
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
