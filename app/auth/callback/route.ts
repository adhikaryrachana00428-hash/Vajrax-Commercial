import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/slicer';

  if (code) {
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);

      if (!error && data?.user) {
        const uEmail = data.user.email || '';
        const isCollege = uEmail.toLowerCase().endsWith('@svyasa-sas.edu.in');
        const isAdmin = uEmail.toLowerCase().includes('admin');

        const mockUser = {
          id: data.user.id,
          email: uEmail,
          user_metadata: {
            is_college: isCollege,
            role: isAdmin ? 'admin' : 'user',
          },
        };

        // Check if profile is complete
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        let isProfileComplete = false;
        if (profile) {
          const hasBaseInfo = Boolean(profile.first_name && profile.last_name && profile.whatsapp_number);
          const hasAddress = Boolean(profile.address_line && profile.city && profile.pincode);
          
          if (isCollege) {
            isProfileComplete = hasBaseInfo;
          } else {
            isProfileComplete = hasBaseInfo && hasAddress;
          }
        }

        let targetUrl = `${origin}${next.startsWith('/') ? next : '/' + next}`;
        
        // Force onboarding if profile is incomplete
        if (!isProfileComplete && !isAdmin) {
          targetUrl = `${origin}/profile?onboarding=true`;
        }

        const response = NextResponse.redirect(targetUrl);
        response.cookies.set(
          'vajrax-mock-user',
          encodeURIComponent(JSON.stringify(mockUser)),
          { path: '/', maxAge: 86400 }
        );
        return response;
      }
    } catch (err) {
      console.error('Auth callback exchange error:', err);
    }
  }

  const fallbackUrl = `${origin}${next.startsWith('/') ? next : '/' + next}`;
  return NextResponse.redirect(fallbackUrl);
}
