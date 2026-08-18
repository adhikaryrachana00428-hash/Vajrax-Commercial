import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import './globals.css';

export const metadata: Metadata = {
  title: 'VajraX 3D Printing - High Precision Bambu Lab Slicing & Printing Engine',
  description: 'Production-grade 3D printing web application with instant cloud slicing, dynamic dual pricing, and real-time Bambu printer queue tracking.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-[#000000] text-slate-100 min-h-screen flex flex-col antialiased selection:bg-white/20 selection:text-white font-['Inter',sans-serif]">
        <Navbar />
        <div className="flex-1 flex flex-col">
          {children}
        </div>
        <footer className="border-t border-zinc-900 py-6 text-center text-xs text-zinc-600 bg-[#000000]">
          <p>© 2026 VajraX Robotics Lab. All 3D STL files are automatically deleted after printing for privacy.</p>
        </footer>
      </body>
    </html>
  );
}

