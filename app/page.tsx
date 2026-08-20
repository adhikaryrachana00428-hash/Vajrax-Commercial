'use client';

import Link from 'next/link';
import Footer from '@/components/Footer';

export default function LandingPage() {
  return (
    <div className="relative min-h-screen w-screen bg-[#000000] text-white selection:bg-white/20 selection:text-white flex flex-col">
      {/* Abstract Grid Background */}
      <div className="absolute inset-0 bg-grid-pattern pointer-events-none z-0" />

      {/* Faint Radial Gradient Glow (Center) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-to-r from-cyan-500/10 to-purple-500/10 rounded-full blur-3xl pointer-events-none z-0 opacity-20" />

      {/* Top Header Navigation: 3 Minimal Icons aligned to Top Right */}
      <nav className="fixed top-0 right-0 w-full z-50 flex justify-end items-center px-4 sm:px-6 h-16 bg-transparent pointer-events-auto">
        <div className="flex items-center gap-2">
          {/* Icon 1: Track Order (/orders/lookup) */}
          <Link
            href="/orders/lookup"
            title="Track Order"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="lucide lucide-box"
            >
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path>
              <path d="m3.3 7 8.7 5 8.7-5"></path>
              <path d="M12 22V12"></path>
            </svg>
          </Link>

          {/* Icon 2: Slice Engine (/slicer) */}
          <Link
            href="/slicer"
            title="Slice Engine"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="lucide lucide-activity"
            >
              <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"></path>
            </svg>
          </Link>

          {/* Icon 3: Profile (/profile) */}
          <Link
            href="/profile"
            title="Profile"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="lucide lucide-user"
            >
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </Link>
        </div>
      </nav>

      {/* Main Hero Section (Centered) — flex-1 fills available height */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-10 px-4 md:px-16 w-full max-w-5xl mx-auto text-center">
        <div className="w-full flex flex-col items-center text-center">
          {/* Headline */}
          <h1 className="font-['Space_Grotesk'] text-5xl sm:text-7xl lg:text-8xl font-bold tracking-tight text-white mb-6 leading-[1.05] max-w-4xl mx-auto">
            <span className="inline-flex items-center justify-center gap-3 sm:gap-4 whitespace-nowrap">
              Welcome to <img src="/vaj_com_wordmark.jpg" alt="VajraX" className="h-[0.75em] w-auto mix-blend-screen translate-y-[0.05em]" />
            </span>
            <br className="hidden sm:block" />
            <span className="metallic-text">3D Printing Service</span>
          </h1>

          {/* Subheadline */}
          <p className="font-['Inter'] text-zinc-400 text-base sm:text-xl mb-10 max-w-2xl mx-auto font-normal">
            Drop your .stl file. Get exact filament pricing. Track your print queue
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 w-full sm:w-auto">
            <Link
              href="/slicer"
              className="w-full sm:w-auto px-6 py-3 rounded-md font-['Inter'] text-xs font-semibold bg-white/5 backdrop-blur-md border border-cyan-500/50 text-white hover:bg-white/10 transition-all shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] flex items-center justify-center gap-2 group"
            >
              <span>Start Printing</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="lucide lucide-arrow-right group-hover:translate-x-0.5 transition-transform"
              >
                <path d="M5 12h14"></path>
                <path d="m12 5 7 7-7 7"></path>
              </svg>
            </Link>

            <Link
              href="/orders/lookup"
              className="w-full sm:w-auto px-6 py-3 rounded-md font-['Inter'] text-xs font-semibold bg-transparent text-zinc-400 hover:text-white transition-colors flex items-center justify-center gap-2"
            >
              Track Order
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}


