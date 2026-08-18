'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function Navbar() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();

  useEffect(() => {
    setMounted(true);

    const checkUserSession = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (data?.user?.email) {
          setUserEmail(data.user.email);
          setUserRole(data.user.user_metadata?.role || (data.user.email.toLowerCase().includes('admin') ? 'admin' : 'user'));
          setLoading(false);
          return;
        }
      } catch {}

      const match = document.cookie.match(/vajrax-mock-user=([^;]+)/);
      if (match) {
        try {
          const mockUser = JSON.parse(decodeURIComponent(match[1]));
          if (mockUser?.email) {
            setUserEmail(mockUser.email);
            setUserRole(mockUser.user_metadata?.role || (mockUser.email.toLowerCase().includes('admin') ? 'admin' : 'user'));
          }
        } catch {}
      }
      setLoading(false);
    };

    checkUserSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      if (session?.user?.email) {
        setUserEmail(session.user.email);
        setUserRole(session.user.user_metadata?.role || (session.user.email.toLowerCase().includes('admin') ? 'admin' : 'user'));
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (pathname === '/' || pathname.startsWith('/admin')) {
    return null;
  }

  const handleSignOut = async () => {
    try { await supabase.auth.signOut(); } catch {}
    document.cookie = 'vajrax-mock-user=; path=/; max-age=0';
    setUserEmail(null);
    setUserRole(null);
    router.push('/login');
  };

  const isCollege = userEmail?.toLowerCase().trim().endsWith('@svyasa-sas.edu.in');
  const isAdmin = mounted && (userRole === 'admin' || Boolean(userEmail?.toLowerCase().includes('admin')));


  return (
    <header className="sticky top-0 z-50 bg-[#000000] border-b border-zinc-800">
      <div className="w-full flex justify-between items-center px-8 md:px-16 h-20">
        {/* Left Branding */}
        <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-10 h-10 flex items-center justify-center">
            <img src="/vaj_com_logo.jpg" alt="VajraX Logo" className="w-full h-full object-contain" />
          </div>
          <div className="h-4 flex items-center justify-start hidden sm:flex">
            <img src="/vaj_com_wordmark.jpg" alt="VajraX" className="h-full w-auto object-contain" />
          </div>
        </Link>

        {/* Right 3 Icons */}
        <div className="flex items-center gap-3">
          <Link
            href="/orders/lookup"
            title="Track Order"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-box">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path>
              <path d="m3.3 7 8.7 5 8.7-5"></path>
              <path d="M12 22V12"></path>
            </svg>
          </Link>
          <Link
            href="/slicer"
            title="Slice Engine"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-activity">
              <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"></path>
            </svg>
          </Link>
          <Link
            href="/profile"
            title="Profile"
            className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-user">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          </Link>
        </div>
      </div>
    </header>
  );
}

