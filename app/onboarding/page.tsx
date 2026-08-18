'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { getUserProfile, saveUserProfile } from '@/lib/profile';
import { UserProfile } from '@/lib/supabase/types';

export default function OnboardingPage() {
  const [userEmail, setUserEmail] = useState<string>('student@svyasa-sas.edu.in');
  const [userId, setUserId] = useState<string>('usr-dev-123');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');

  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Karnataka');
  const [pincode, setPincode] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRouter();
  const supabase = createClient();

  const isCollege = userEmail.toLowerCase().trim().endsWith('@svyasa-sas.edu.in');

  useEffect(() => {
    const initProfile = async () => {
      let email = 'student@svyasa-sas.edu.in';
      let id = 'usr-dev-123';

      try {
        const { data } = await supabase.auth.getUser();
        if (data?.user?.email) {
          email = data.user.email;
          id = data.user.id;
        }
      } catch {}

      // Fallback check mock cookie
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

      // Load existing profile if any
      const existing = await getUserProfile(id, email);
      if (existing) {
        setFirstName(existing.first_name || '');
        setLastName(existing.last_name || '');
        setWhatsappNumber(existing.whatsapp_number || '');
        setAddressLine(existing.address_line || '');
        setCity(existing.city || '');
        setState(existing.state || 'Karnataka');
        setPincode(existing.pincode || '');
      }
    };

    initProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      if (!firstName || !lastName || !whatsappNumber) {
        throw new Error('Please fill in all mandatory contact details.');
      }

      if (!isCollege && (!addressLine || !city || !pincode)) {
        throw new Error('External customers must provide complete shipping address details.');
      }

      const profileData: UserProfile = {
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

      await saveUserProfile(profileData);

      // Redirect to slicer
      router.push('/slicer');
    } catch (err: any) {
      setError(err.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto my-10 glass-panel p-8 rounded-2xl border border-slate-800 space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center mx-auto shadow-lg shadow-cyan-500/20">
          <span className="text-2xl">👤</span>
        </div>
        <h2 className="text-2xl font-bold text-white">Complete Profile Onboarding</h2>
        <p className="text-xs text-slate-400">Save your contact and shipping details once for instant 1-click orders.</p>
      </div>

      {/* Domain Badge */}
      {isCollege ? (
        <div className="bg-emerald-950/70 border border-emerald-700/80 p-3.5 rounded-xl text-xs text-emerald-300 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <span className="text-base">🎓</span>
            <div>
              <strong className="text-white block font-bold">College Member Account</strong>
              <span className="text-emerald-400 font-mono text-[11px]">{userEmail}</span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded bg-emerald-900/80 text-emerald-200 font-semibold text-[11px]">Lab Pickup Enabled</span>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-700 p-3.5 rounded-xl text-xs text-slate-300 flex items-center justify-between">
          <div>
            <strong className="text-white block font-semibold">Standard Customer Account</strong>
            <span className="text-slate-400 font-mono text-[11px]">{userEmail}</span>
          </div>
          <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 font-mono text-[11px]">PAN India Shipping</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name Fields */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">First Name *</label>
            <input
              type="text"
              required
              placeholder="First Name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">Last Name *</label>
            <input
              type="text"
              required
              placeholder="Last Name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* WhatsApp Number */}
        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">WhatsApp Phone Number *</label>
          <input
            type="tel"
            required
            placeholder="+91 98765 43210"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        {/* Address Fields - ONLY rendered for External users */}
        {!isCollege ? (
          <div className="space-y-3 border-t border-slate-800 pt-4">
            <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Default Shipping Address</h4>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Street Address & Area *</label>
              <input
                type="text"
                required
                placeholder="Building No, Street, Area"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs text-slate-400 mb-1">City *</label>
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">State *</label>
                <input
                  type="text"
                  required
                  placeholder="State"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Pincode *</label>
                <input
                  type="text"
                  required
                  placeholder="6-digit Pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3 bg-slate-900/60 border border-slate-800 rounded-xl text-xs text-slate-400">
            🏢 <strong>SVYASA Robotics Lab Pickup:</strong> Address fields are hidden for college members. Your orders will automatically be ready for pickup at the lab.
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-950/60 border border-red-800 text-red-300 text-xs rounded-xl">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white shadow-lg disabled:opacity-50 transition-all"
        >
          {saving ? 'Saving Profile...' : 'Save Profile & Continue to Slicer 🚀'}
        </button>
      </form>
    </div>
  );
}
