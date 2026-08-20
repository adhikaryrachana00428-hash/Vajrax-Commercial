export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#000000] text-white flex flex-col">
      {/* Subtle grid background */}
      <div className="fixed inset-0 bg-grid-pattern pointer-events-none z-0 opacity-50" />

      {/* Page content */}
      <main className="relative z-10 flex-1 w-full max-w-3xl mx-auto px-6 py-14">
        {children}
      </main>
    </div>
  );
}
