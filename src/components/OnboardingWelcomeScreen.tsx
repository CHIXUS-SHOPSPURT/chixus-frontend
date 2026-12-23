import React from 'react';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Globe2,
  ScanLine,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import heroPcbImage from '../assets/images/chixus_hero_pcb_clean_1794819731664.jpg';
import { tr } from '../i18n/translations';

interface OnboardingWelcomeScreenProps {
  onGetStarted: () => void;
  onStartInspection: () => void;
  onSignIn: () => void;
  onExploreGuest?: () => void;
  language?: string;
  logoSrc: string;
}

const capabilities = [
  {
    icon: ScanLine,
    title: 'Visual Fault Inspection',
    description: 'Start with equipment imagery and a structured visual inspection workflow.',
  },
  {
    icon: BrainCircuit,
    title: 'AI-Assisted Diagnostics',
    description: 'Turn inspection evidence into understandable diagnostic guidance.',
  },
  {
    icon: ShieldCheck,
    title: 'Safety & Verification',
    description: 'Keep safety checks and verification at the centre of technical work.',
  },
  {
    icon: Globe2,
    title: 'Operator Network',
    description: 'Build connections between technicians, workshops and engineering talent.',
  },
];

export const OnboardingWelcomeScreen: React.FC<OnboardingWelcomeScreenProps> = ({
  onGetStarted,
  onStartInspection,
  onSignIn,
  onExploreGuest,
  language = 'English',
  logoSrc,
}) => {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      id="chixus-onboarding-welcome"
      className="fixed inset-0 z-[99999] overflow-y-auto bg-[#050912] text-slate-100 selection:bg-sky-400/30 selection:text-white"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 opacity-70" style={{
        background: 'radial-gradient(60% 45% at 76% 24%, rgba(0,128,255,.16), transparent 70%), radial-gradient(45% 40% at 12% 70%, rgba(0,198,255,.08), transparent 70%)'
      }} />

      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#050912]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="#home" className="flex items-center gap-3" aria-label="CHIXUS home">
            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-sky-400/40 bg-slate-950 shadow-[0_0_24px_rgba(0,145,255,.2)]">
              <img src={logoSrc} alt="CHIXUS" className="h-full w-full object-cover" />
            </span>
            <span className="font-bold tracking-[.2em] text-white" style={{ fontFamily: "'Chakra Petch', sans-serif" }}>CHIXUS</span>
          </a>

          <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex" aria-label="Main navigation">
            <button onClick={() => scrollTo('home')} className="transition hover:text-sky-300">Home</button>
            <button onClick={() => scrollTo('inspect')} className="transition hover:text-sky-300">Inspect</button>
            <button onClick={() => scrollTo('capabilities')} className="transition hover:text-sky-300">Capabilities</button>
            <button onClick={() => scrollTo('network')} className="transition hover:text-sky-300">Network</button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button type="button" onClick={onSignIn} className="hidden rounded-full border border-white/15 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-sky-400/60 hover:text-white sm:inline-flex">
              {tr('Sign In', language)}
            </button>
            <button type="button" onClick={onGetStarted} className="inline-flex items-center gap-2 rounded-full bg-sky-500 px-4 py-2.5 text-sm font-bold text-white shadow-[0_0_24px_rgba(0,145,255,.24)] transition hover:bg-sky-400 sm:px-5">
              {tr('Get Started', language)} <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </header>

      <main id="home" className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <section className="grid min-h-[680px] items-center gap-12 py-14 lg:grid-cols-2 lg:py-20">
          <div className="relative z-10">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/[0.08] px-4 py-2 text-[11px] font-bold uppercase tracking-[.17em] text-sky-300">
              <span className="h-2 w-2 rounded-full bg-sky-400 shadow-[0_0_12px_#38bdf8]" />
              Engineering diagnostics platform
            </div>
            <h1 className="max-w-2xl text-5xl font-extrabold leading-[1.02] tracking-[-.055em] text-white sm:text-6xl xl:text-7xl" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              Understand.<br />Diagnose.<span className="bg-gradient-to-r from-sky-300 via-blue-400 to-cyan-300 bg-clip-text text-transparent"> Resolve.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              Capture equipment imagery, investigate possible faults with AI-assisted diagnostics, and give technical teams clearer paths from inspection to resolution.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={onGetStarted} className="inline-flex min-h-14 items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 px-7 text-sm font-extrabold text-white shadow-[0_12px_40px_rgba(0,115,255,.25)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_48px_rgba(0,145,255,.35)]">
                Start Inspection <ArrowRight size={18} />
              </button>
              <button type="button" onClick={onSignIn} className="inline-flex min-h-14 items-center justify-center rounded-xl border border-white/15 bg-white/[0.035] px-7 text-sm font-bold text-slate-100 transition hover:border-sky-400/50 hover:bg-sky-400/[0.06] sm:hidden">
                {tr('Sign In', language)}
              </button>
              {onExploreGuest && (
                <button type="button" onClick={onExploreGuest} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl border border-white/15 px-6 text-sm font-semibold text-slate-300 transition hover:border-sky-400/50 hover:text-white">
                  Explore CHIXUS <ArrowRight size={16} />
                </button>
              )}
            </div>
            {onExploreGuest && <p className="mt-3 text-xs text-slate-500">Continue without creating an account.</p>}
            <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/[0.08] pt-6 text-xs font-medium text-slate-400">
              <span className="inline-flex items-center gap-2"><Zap size={15} className="text-sky-400" /> AI-assisted inspection</span>
              <span className="inline-flex items-center gap-2"><ShieldCheck size={15} className="text-sky-400" /> Safety-aware workflows</span>
              <span className="inline-flex items-center gap-2"><Activity size={15} className="text-sky-400" /> Built for technical work</span>
            </div>
          </div>

          <div id="inspect" className="relative scroll-mt-28">
            <div aria-hidden="true" className="absolute -inset-8 rounded-[3rem] bg-sky-500/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-[1.7rem] border border-sky-400/30 bg-[#071321] p-2 shadow-[0_30px_100px_rgba(0,0,0,.65),0_0_55px_rgba(0,128,255,.13)]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2 text-sm font-bold text-white"><ScanLine size={17} className="text-sky-300" /> CHIXUS Inspect</div>
                <span className="inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-300" /> Visual demo</span>
              </div>
              <div className="chixus-inspection-visual relative aspect-[4/3] overflow-hidden rounded-xl bg-[#09101b] sm:aspect-[16/11]">
                <img src={heroPcbImage} alt="Circuit board shown in a visual inspection demonstration" className="h-full w-full object-cover brightness-[.78] contrast-[1.12]" draggable={false} />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06101d]/85 via-transparent to-[#06101d]/20" />
                <div className="pointer-events-none absolute inset-0 matrix-grid-bg opacity-40" />
                <div className="chixus-landing-scan-line pointer-events-none absolute inset-x-0 top-0 h-[3px] opacity-90" style={{ background: 'linear-gradient(180deg, transparent 0%, rgba(56,189,248,.04) 70%, rgba(56,189,248,.95) 100%)', boxShadow: '0 0 22px 5px rgba(14,165,233,.55)' }} />
                <div className="pointer-events-none absolute inset-5 rounded-lg border border-sky-300/25">
                  <span className="absolute -left-px -top-px h-7 w-7 border-l-2 border-t-2 border-sky-300" />
                  <span className="absolute -right-px -top-px h-7 w-7 border-r-2 border-t-2 border-sky-300" />
                  <span className="absolute -bottom-px -left-px h-7 w-7 border-b-2 border-l-2 border-sky-300" />
                  <span className="absolute -bottom-px -right-px h-7 w-7 border-b-2 border-r-2 border-sky-300" />
                </div>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                  <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-sky-300">Inspection sequence</p><p className="mt-1 text-sm font-semibold text-white sm:text-base">Visual analysis in progress</p></div>
                  <div className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-right backdrop-blur"><p className="font-mono text-[10px] text-slate-400">MODE</p><p className="text-xs font-bold text-white">DEMO</p></div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 px-3 py-4 sm:px-5">
                {['Image capture', 'Visual review', 'Diagnostic guidance'].map((label, index) => (
                  <div key={label} className="flex items-center gap-2 text-[10px] font-semibold text-slate-300 sm:text-xs">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-sky-400/30 bg-sky-400/10 text-sky-300">{index + 1}</span>{label}
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-3 text-center text-[10px] text-slate-500">Illustrative interface animation — not a live inspection result.</p>
          </div>
        </section>

        <section id="capabilities" className="scroll-mt-28 border-t border-white/[0.08] py-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">One connected workflow</p>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Technical work, with greater clarity.</h2>
            <p className="mt-4 text-sm leading-7 text-slate-400 sm:text-base">CHIXUS brings visual inspection, diagnostic support, safety-conscious processes and operator collaboration into one engineering-focused platform.</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {capabilities.map(({ icon: Icon, title, description }) => (
              <article key={title} className="group rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.055] to-white/[0.015] p-6 transition duration-300 hover:-translate-y-1 hover:border-sky-400/35 hover:shadow-[0_18px_50px_rgba(0,100,220,.10)]">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-300 transition group-hover:bg-sky-400/15"><Icon size={23} /></div>
                <h3 className="mt-6 text-base font-bold text-white">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-400">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="grid items-center gap-10 border-t border-white/[0.08] py-20 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-3xl border border-sky-400/15 bg-[#081321] p-5 sm:p-8">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />
            <div className="relative grid grid-cols-2 gap-3">
              <div className="col-span-2 rounded-2xl border border-white/10 bg-black/25 p-5">
                <div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-widest text-slate-400">CHIXUS platform</span><Cpu size={20} className="text-sky-300" /></div>
                <p className="mt-5 text-2xl font-bold text-white sm:text-3xl">From image to insight.</p>
                <p className="mt-2 text-sm text-slate-400">A clearer process for investigating equipment issues.</p>
                <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 rounded-full bg-gradient-to-r from-sky-500 to-cyan-300" /></div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-4"><ScanLine className="text-sky-300" size={22} /><p className="mt-3 text-sm font-bold text-white">Inspect</p><p className="mt-1 text-xs leading-5 text-slate-500">Capture and examine evidence.</p></div>
              <div className="rounded-2xl border border-white/10 bg-black/25 p-4"><Wrench className="text-sky-300" size={22} /><p className="mt-3 text-sm font-bold text-white">Resolve</p><p className="mt-1 text-xs leading-5 text-slate-500">Use guided technical next steps.</p></div>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-sky-300">Designed around technical teams</p>
            <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Built for the people who keep systems working.</h2>
            <p className="mt-5 text-sm leading-7 text-slate-400 sm:text-base">From electronics and electrical systems to mechanical equipment and robotics, CHIXUS is being developed to support technicians, workshops and engineering learners as they inspect, understand and resolve technical problems.</p>
            <ul className="mt-7 space-y-3 text-sm text-slate-300">
              {['Visual-first inspection workflows', 'AI-assisted technical explanations', 'Safety-aware guidance and verification', 'A growing network for technical collaboration'].map(item => <li key={item} className="flex items-start gap-3"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-sky-400" />{item}</li>)}
            </ul>
          </div>
        </section>

        <section id="network" className="scroll-mt-28 pb-16 pt-4">
          <div className="relative overflow-hidden rounded-3xl border border-sky-400/30 bg-gradient-to-r from-[#08264a] via-[#071a34] to-[#07101e] px-6 py-10 sm:px-10 lg:px-14">
            <div aria-hidden="true" className="absolute -right-10 -top-24 h-72 w-72 rounded-full border border-sky-300/10" />
            <div aria-hidden="true" className="absolute -right-2 -top-16 h-56 w-56 rounded-full border border-sky-300/10" />
            <div className="relative flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
              <div><p className="text-xs font-bold uppercase tracking-[.2em] text-sky-300">Connect. Learn. Build.</p><h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">Be part of the CHIXUS Network.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">Connect with a platform being built for technicians, workshops and engineering innovators.</p></div>
              <button type="button" onClick={onGetStarted} className="inline-flex min-h-12 shrink-0 items-center gap-3 rounded-xl bg-sky-500 px-6 text-sm font-extrabold text-white transition hover:bg-sky-400">Get Started <ArrowRight size={17} /></button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.08]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="font-bold tracking-[.18em] text-slate-300">CHIXUS</span>
          <span>Understand. Diagnose. Resolve.</span>
          <span>Engineering diagnostics platform</span>
        </div>
      </footer>
    </div>
  );
};
