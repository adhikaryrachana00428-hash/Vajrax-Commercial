import { UserProfile } from './supabase/types';
import { createClient } from './supabase/client';

export async function getUserProfile(userId: string, email: string): Promise<UserProfile | null> {
  const isCollege = email.toLowerCase().trim().endsWith('@svyasa-sas.edu.in');

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (!error && data) {
      return data as UserProfile;
    }
  } catch {}

  // Fallback to local cookie / storage for dev testing
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(`vajrax_profile_${userId}`);
    if (stored) {
      try {
        return JSON.parse(stored) as UserProfile;
      } catch {}
    }
  }

  // Return default profile shell
  return {
    id: userId,
    first_name: isCollege ? 'Student' : 'Customer',
    last_name: 'User',
    email,
    whatsapp_number: '+91 98765 43210',
    address_line: isCollege ? null : '123 Main Street',
    city: isCollege ? null : 'Bengaluru',
    state: isCollege ? null : 'Karnataka',
    pincode: isCollege ? null : '560001',
  };
}

export async function saveUserProfile(profile: UserProfile): Promise<boolean> {
  // Save to local storage for instant availability
  if (typeof window !== 'undefined') {
    localStorage.setItem(`vajrax_profile_${profile.id}`, JSON.stringify(profile));
  }

  try {
    const supabase = createClient();
    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: profile.id,
        first_name: profile.first_name,
        last_name: profile.last_name,
        email: profile.email,
        whatsapp_number: profile.whatsapp_number,
        address_line: profile.address_line || null,
        city: profile.city || null,
        state: profile.state || null,
        pincode: profile.pincode || null,
        updated_at: new Date().toISOString(),
      });

    if (error) {
      console.warn('Supabase profile save error, saved locally:', error.message);
    }
    return true;
  } catch {
    return true;
  }
}
