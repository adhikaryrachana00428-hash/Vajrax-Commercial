'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getUserProfile, saveUserProfile } from '@/lib/profile';
import { UserProfile } from '@/lib/supabase/types';

export default function ProfilePage() {
  const [userEmail, setUserEmail] = useState<string>('student@svyasa-sas.edu.in');
  const [userId, setUserId] = useState<string>('usr-dev-123');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');

  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Karnataka');
  const [pincode, setPincode] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const supabase = createClient();
  const isCollege = userEmail.toLowerCase().trim().endsWith('@svyasa-sas.edu.in');

  useEffect(() => {
    const init = async () => {
      let email = 'student@svyasa-sas.edu.in';
      let id = 'usr-dev-123';

      try {
        const { data } = await supabase.auth.getUser();
        if (data?.user?.email) {
          email = data.user.email;
          id = data.user.id;
        }
      } catch {}

      const match = document.cookie.match(/vajrax-mock-user=([^;]+)/);
      if (match) {
        try {
          const mockUser = JSON.parse(decodeURIComponent(match[1]));
          if (mockUser?.email) {
            email = mockUser.email;
            id = mockUser.id || id;
          }
        } catch {}
      }

      setUserEmail(email);
      setUserId(id);

      const profile = await getUserProfile(id, email);
      if (profile) {
        setFirstName(profile.first_name || '');
        setLastName(profile.last_name || '');
        setWhatsappNumber(profile.whatsapp_number || '');
        setAddressLine(profile.address_line || '');
        setCity(profile.city || '');
        setState(profile.state || 'Karnataka');
        setPincode(profile.pincode || '');
      }

      setLoading(false);
    };

    init();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      if (!firstName || !lastName || !whatsappNumber) {
        throw new Error('First Name, Last Name, and WhatsApp Number are required.');
      }

      if (!isCollege && (!addressLine || !city || !pincode)) {
        throw new Error('External customers must provide complete shipping address details.');
      }

      const updatedProfile: UserProfile = {
        id: userId,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: userEmail,
        whatsapp_number: whatsappNumber.trim(),
        address_line: isCollege ? null : addressLine.trim(),
        city: isCollege ? null : city.trim(),
        state: isCollege ? null : state.trim(),
        pincode: isCollege ? null : pincode.trim(),
      };

      await saveUserProfile(updatedProfile);
      
      const isOnboarding = typeof window !== 'undefined' && window.location.search.includes('onboarding=true');
      
      if (isOnboarding) {
        setMessage({ type: 'success', text: 'Profile completed! Redirecting to Slicer Engine...' });
        setTimeout(() => {
          window.location.href = '/slicer';
        }, 800);
      } else {
        setMessage({ type: 'success', text: 'Profile details saved successfully!' });
      }
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to save profile changes.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        <p className="text-xs text-zinc-400 font-mono">Loading profile settings...</p>
      </div>
    );
  }

  const isOnboardingView = typeof window !== 'undefined' && window.location.search.includes('onboarding=true');

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#000000] text-white font-['Inter',sans-serif] py-12 px-4 max-w-2xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <h1 className="font-['Space_Grotesk'] text-3xl font-bold tracking-tight">
            {isOnboardingView ? 'Complete Your Profile' : 'Profile Settings'}
          </h1>
          {isCollege && (
            <span className="text-[10px] uppercase font-mono px-2.5 py-1 rounded border bg-emerald-950 text-emerald-300 border-emerald-800">
              College Member
            </span>
          )}
        </div>
        <p className="text-sm text-zinc-400 mt-1">
          {isOnboardingView 
            ? 'Please provide your details before accessing the Slicer Engine.'
            : 'Manage your contact details and default shipping address.'}
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-10">
        {/* Personal Info Section */}
        <section className="space-y-6">
          <h2 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold font-mono">Personal Info</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-widest text-zinc-400 font-mono block" htmlFor="firstName">First Name</label>
              <input
                id="firstName"
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full bg-black border border-zinc-800 rounded-md py-2.5 px-3 text-sm text-white focus:border-zinc-500 focus:outline-none transition-colors"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-widest text-zinc-400 font-mono block" htmlFor="lastName">Last Name</label>
              <input
                id="lastName"
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full bg-black border border-zinc-800 rounded-md py-2.5 px-3 text-sm text-white focus:border-zinc-500 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-widest text-zinc-400 font-mono block" htmlFor="email">Email Address</label>
            <div className="relative">
              <input
                id="email"
                type="email"
                disabled
                value={userEmail}
                className="w-full bg-zinc-950 border border-zinc-900 rounded-md py-2.5 px-3 text-sm text-zinc-500 font-mono cursor-not-allowed"
              />
              <span className="material-symbols-outlined absolute right-3 top-2.5 text-zinc-700 text-sm">lock</span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-widest text-zinc-400 font-mono block" htmlFor="phone">Phone Number</label>
            <input
              id="phone"
              type="tel"
              required
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              className="w-full bg-black border border-zinc-800 rounded-md py-2.5 px-3 text-sm text-white focus:border-zinc-500 focus:outline-none transition-colors"
            />
          </div>
        </section>

        <div className="h-px w-full bg-zinc-900"></div>

        {/* Shipping Address Section */}
        <section className="space-y-6">
          <h2 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold font-mono">Default Shipping Address</h2>
          
          {isCollege ? (
            <div className="bg-zinc-950 border border-zinc-900 rounded-md p-5 flex items-start gap-4">
              <span className="material-symbols-outlined text-zinc-500 mt-0.5">info</span>
              <div>
                <p className="text-sm text-zinc-300 font-medium">College accounts are restricted to free Robotics Lab pickup.</p>
                <p className="text-xs text-zinc-600 mt-1">Delivery options are disabled for @svyasa-sas.edu.in domains.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[11px] uppercase tracking-widest text-zinc-400 font-mono block">Street Address</label>
                <input
                  type="text"
                  required
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full bg-black border border-zinc-800 rounded-md py-2.5 px-3 text-sm text-white focus:border-zinc-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-widest text-zinc-400 font-mono block">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded-md py-2.5 px-3 text-sm text-white focus:border-zinc-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-widest text-zinc-400 font-mono block">State</label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded-md py-2.5 px-3 text-sm text-white focus:border-zinc-500 focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-widest text-zinc-400 font-mono block">Pincode</label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full bg-black border border-zinc-800 rounded-md py-2.5 px-3 text-sm text-white focus:border-zinc-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {message && (
          <div className={`p-3 rounded border text-xs font-mono ${message.type === 'error' ? 'bg-red-950/60 border-red-800 text-red-300' : 'bg-zinc-900 border-zinc-700 text-zinc-200'}`}>
            {message.text}
          </div>
        )}

        {/* Actions */}
        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 bg-zinc-900 border border-zinc-700 hover:bg-white hover:text-black text-white px-6 py-2.5 rounded-md transition-colors font-medium text-xs font-mono uppercase disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-sm">save</span>
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

