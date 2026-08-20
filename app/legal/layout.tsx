import Link from 'next/link';
import Footer from '@/components/Footer';

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#000000] text-white flex flex-col">
      {/* Subtle grid background */}
      <div className="fixed inset-0 bg-grid-pattern pointer-events-none z-0 opacity-50" />

      {/* Top nav bar */}
      <nav className="relative z-10 w-full border-b border-white/5 bg-black/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <img
              src="/vaj_com_wordmark.jpg"
              alt="VajraX"
              className="h-5 w-auto mix-blend-screen opacity-90 group-hover:opacity-100 transition-opacity"
            />
          </Link>
          <Link
            href="/slicer"
            className="text-xs font-['Inter'] font-medium text-zinc-400 hover:text-white transition-colors"
          >
            Start Printing →
          </Link>
        </div>
      </nav>

      {/* Page content */}
      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-6 py-14">
        {children}
      </main>

      <Footer />
    </div>
  );
}
