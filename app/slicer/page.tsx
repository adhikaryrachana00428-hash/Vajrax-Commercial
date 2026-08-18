'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import StlViewer from '@/components/StlViewer';
import { createClient } from '@/lib/supabase/client';
import { getUserProfile } from '@/lib/profile';
import { QualityPreset, InfillPreset, PrintColor, DeliveryType, UserProfile } from '@/lib/supabase/types';

interface SliceApiResponse {
  success: boolean;
  stl_file_name: string;
  file_size_mb: number;
  bounding_box: { x: number; y: number; z: number };
  calculated_weight_grams: number;
  estimated_print_time_seconds: number;
  quality_preset: QualityPreset;
  infill_preset: InfillPreset;
  customer_type: 'COLLEGE' | 'EXTERNAL';
  is_college_account: boolean;
  allowed_delivery: DeliveryType[];
  print_rate_per_gram: number;
  raw_calculated_cost: number;
  is_minimum_fee_applied: boolean;
  min_order_fee: number;
  print_cost: number;
  requires_admin_review: boolean;
  review_reasons: string[];
  initial_status: string;
}

export default function SlicerPage() {
  const router = useRouter();

  // Auth Session & Profile State
  const [userEmail, setUserEmail] = useState<string>('student@svyasa-sas.edu.in');
  const [userId, setUserId] = useState<string>('00000000-0000-0000-0000-000000000123');
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Configurator state
  const [file, setFile] = useState<File | null>(null);
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>('NORMAL');
  const [infillPreset, setInfillPreset] = useState<InfillPreset>('STANDARD_25');
  const [color, setColor] = useState<PrintColor>('WHITE');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('LAB_PICKUP');

  // Slicing & API state
  const [slicing, setSlicing] = useState<boolean>(false);
  const [sliceData, setSliceData] = useState<SliceApiResponse | null>(null);
  const [sliceError, setSliceError] = useState<string | null>(null);

  // Queue state
  const [queueWaitTime, setQueueWaitTime] = useState<string | null>(null);

  // Checkout modal state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [submittingOrder, setSubmittingOrder] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const supabase = createClient();

  const isCollege = userEmail.toLowerCase().trim().endsWith('@svyasa-sas.edu.in');

  const [initializing, setInitializing] = useState<boolean>(true);

  // Check profile completeness (legacy variable for other components, though we now check on mount)
  const isProfileComplete = Boolean(
    profile &&
    profile.first_name &&
    profile.last_name &&
    profile.whatsapp_number &&
    (isCollege || (profile.address_line && profile.city && profile.pincode))
  );

  // Fetch user session & saved profile on load
  useEffect(() => {
    const initUser = async () => {
      let email = 'student@svyasa-sas.edu.in';
      let id = '00000000-0000-0000-0000-000000000123';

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

      // Load profile and enforce completion
      const userProf = await getUserProfile(id, email);
      
      const isCollegeCheck = email.toLowerCase().trim().endsWith('@svyasa-sas.edu.in');
      const hasBaseInfo = Boolean(userProf?.first_name && userProf?.last_name && userProf?.whatsapp_number);
      const hasAddress = Boolean(userProf?.address_line && userProf?.city && userProf?.pincode);
      const complete = isCollegeCheck ? hasBaseInfo : (hasBaseInfo && hasAddress);

      if (!complete) {
        router.replace('/profile?onboarding=true');
        return; // Don't turn off initializing state, let it redirect
      }

      setProfile(userProf);
      setInitializing(false);
    };

    initUser();
  }, [router, supabase.auth]);

  // Lock delivery to LAB_PICKUP if college account
  useEffect(() => {
    if (isCollege) {
      setDeliveryType('LAB_PICKUP');
    }
  }, [isCollege]);

  // Fetch live queue wait time
  useEffect(() => {
    fetch('/api/queue/tracker')
      .then((res) => res.json())
      .then((data) => {
        if (data?.summary?.estimated_wait_time_for_new_order) {
          setQueueWaitTime(data.summary.estimated_wait_time_for_new_order);
        }
      })
      .catch(() => {});
  }, []);

  // Core function to trigger POST /api/slice
  const runSliceRequest = async (currentFile: File, email: string, quality: QualityPreset, infill: InfillPreset) => {
    setSlicing(true);
    setSliceError(null);

    try {
      const formData = new FormData();
      formData.append('stl_file', currentFile);
      formData.append('quality_preset', quality);
      formData.append('infill_preset', infill);
      if (email) formData.append('user_email', email);

      const res = await fetch('/api/slice', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to slice STL model.');
      }

      setSliceData(data);
    } catch (err: any) {
      setSliceError(err.message || 'Slicing engine error.');
    } finally {
      setSlicing(false);
    }
  };

  const handleFileSelect = (selectedFile: File) => {
    if (selectedFile.size > 200 * 1024 * 1024) {
      setSliceError('Selected file exceeds maximum limit of 200 MB.');
      return;
    }
    setFile(selectedFile);
    runSliceRequest(selectedFile, userEmail, qualityPreset, infillPreset);
  };

  const handleQualityChange = (newQuality: QualityPreset) => {
    setQualityPreset(newQuality);
    if (file) {
      runSliceRequest(file, userEmail, newQuality, infillPreset);
    }
  };

  const handleInfillChange = (newInfill: InfillPreset) => {
    setInfillPreset(newInfill);
    if (file) {
      runSliceRequest(file, userEmail, qualityPreset, newInfill);
    }
  };

  // Submit Order to backend using saved profile details (1-Click Confirmation)
  const handlePlaceOrder = async () => {
    if (!file || !sliceData || !profile) return;

    setSubmittingOrder(true);
    setCheckoutError(null);

    try {
      const formData = new FormData();
      formData.append('stl_file', file);
      formData.append('stl_file_name', file.name);
      formData.append('file_size_mb', sliceData.file_size_mb.toString());
      formData.append('bounding_box', JSON.stringify(sliceData.bounding_box));
      formData.append('calculated_weight_grams', sliceData.calculated_weight_grams.toString());
      formData.append('model_weight', (sliceData.calculated_weight_grams * 0.83).toFixed(2));
      formData.append('support_weight', (sliceData.calculated_weight_grams * 0.17).toFixed(2));
      formData.append('estimated_print_time_seconds', sliceData.estimated_print_time_seconds.toString());
      formData.append('quality_preset', qualityPreset);
      formData.append('infill_preset', infillPreset);
      formData.append('color', color);
      formData.append('customer_type', sliceData.customer_type || (isCollege ? 'COLLEGE' : 'EXTERNAL'));
      formData.append('print_cost', sliceData.print_cost.toString());
      formData.append('delivery_type', deliveryType);
      formData.append('contact_whatsapp', profile.whatsapp_number);
      formData.append('customer_name', `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Student Customer');
      formData.append('requires_admin_review', sliceData.requires_admin_review ? 'true' : 'false');

      if (deliveryType === 'PAN_INDIA_SHIPPING' && !isCollege) {
        const shippingAddressObj = {
          fullName: `${profile.first_name} ${profile.last_name}`,
          street: profile.address_line || '',
          city: profile.city || '',
          state: profile.state || 'Karnataka',
          pincode: profile.pincode || '',
          phone: profile.whatsapp_number,
        };
        formData.append('shipping_address', JSON.stringify(shippingAddressObj));
      }

      const res = await fetch('/api/orders/create', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'x-dev-user-id': userId,
          'x-dev-user-email': userEmail,
        },
        body: formData,
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        const errorMessage = result.error || result.details || 'Failed to place order.';
        throw new Error(errorMessage);
      }

      if (result.order?.id && result.razorpay_order_id) {
        const options = {
          key: result.razorpay_key_id,
          amount: Math.round(result.order.total_price * 100),
          currency: "INR",
          name: "VajraX 3D Printing",
          description: "Order Payment",
          order_id: result.razorpay_order_id,
          handler: async function (response: any) {
            try {
              const verifyRes = await fetch('/api/verify-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
              const verifyData = await verifyRes.json();
              
              if (verifyRes.ok && verifyData.success) {
                router.push(`/orders/${result.order.id}?payment=success`);
              } else {
                setCheckoutError('Payment verification failed. Please contact support.');
                router.push(`/orders/${result.order.id}?payment=failed`);
              }
            } catch (err) {
              setCheckoutError('Payment verification error.');
              router.push(`/orders/${result.order.id}?payment=failed`);
            }
          },
          prefill: {
            name: `${profile.first_name || ''} ${profile.last_name || ''}`.trim(),
            email: userEmail,
            contact: profile.whatsapp_number
          },
          theme: {
            color: "#00E5FF"
          },
          modal: {
            ondismiss: function() {
              router.push(`/orders/${result.order.id}?payment=pending`);
            }
          }
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.open();
        
      } else if (result.order?.id) {
        // Free order (amount 0) or Razorpay not configured
        router.push(`/orders/${result.order.id}`);
      } else {
        router.push('/orders');
      }
    } catch (err: any) {
      setCheckoutError(err.message || 'Order creation failed.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
          <p className="text-zinc-500 font-mono text-xs">Authenticating Workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-[#000000] text-white font-['Inter',sans-serif] bg-dot-pattern py-8 px-8 md:px-16 space-y-8">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      {/* Header Section */}
      <div className="flex flex-row items-end justify-between w-full pt-2">
        <div>
          <h1 className="font-['Space_Grotesk'] text-2xl font-bold text-white tracking-tight">Slicer Engine</h1>
          <p className="text-zinc-400 text-xs mt-1">Upload .stl for mesh analysis and pricing.</p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-white">
          <span className="w-2 h-2 rounded-full bg-zinc-400 pulse-dot"></span>
          <span>Queue: {queueWaitTime || 'Immediate'}</span>
        </div>
      </div>

      {/* Main Workspace Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 min-h-[580px]">
        {/* Left Column: 3D Viewport & Upload Box (Span 2 of 3) */}
        <div className="lg:col-span-2 flex flex-col space-y-4">
          {!file ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 w-full min-h-[460px] border border-dashed border-zinc-800 rounded bg-[#000000] flex flex-col items-center justify-center p-8 cursor-pointer hover:border-zinc-700 transition-colors group"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".stl"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
              />
              <div className="flex flex-col items-center gap-3 text-zinc-400 group-hover:text-white transition-colors text-center">
                <div className="w-8 h-8 rounded border border-zinc-700 flex items-center justify-center text-zinc-400 group-hover:border-zinc-400 group-hover:text-white transition-colors">
                  <span className="material-symbols-outlined text-base">upload</span>
                </div>
                <span className="font-['Inter'] text-sm text-zinc-400 font-normal">Drop .stl file here.</span>
              </div>
            </div>
          ) : (
            <div className="flex-1 w-full min-h-[460px] flex flex-col">
              <StlViewer
                file={file}
                boundingBox={sliceData?.bounding_box}
                color={color}
                onChangeFile={() => { setFile(null); setSliceData(null); }}
              />
            </div>



          )}

          {/* Admin Review Warning Banner */}
          {sliceData?.requires_admin_review && (
            <div className="bg-zinc-950 border border-zinc-800 p-4 rounded text-xs flex items-start gap-3 text-zinc-300">
              <span className="material-symbols-outlined text-amber-400 text-sm mt-0.5">warning</span>
              <div>
                <strong className="font-semibold block text-white">Requires Free Admin Manual Review</strong>
                <ul className="list-disc list-inside mt-1 space-y-0.5 text-zinc-400">
                  {sliceData.review_reasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
                <p className="mt-1 text-zinc-500">You can still submit your order! Our Robotics Lab admin team will inspect and approve it for payment.</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Clean Monochrome Controls (Span 1 of 3) */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          {/* PRINT QUALITY */}
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-medium">PRINT QUALITY</span>
              {slicing && <div className="w-3 h-3 border-2 border-white/20 border-t-white rounded-full animate-spin" />}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div
                onClick={() => handleQualityChange('NORMAL')}
                className={`p-3 rounded border flex items-center justify-between cursor-pointer transition-colors ${
                  qualityPreset === 'NORMAL'
                    ? 'border-white bg-[#000000]'
                    : 'border-zinc-800 hover:border-zinc-700 bg-[#000000]'
                }`}
              >
                <span className={`text-xs font-['Space_Grotesk'] ${qualityPreset === 'NORMAL' ? 'text-white font-semibold' : 'text-zinc-400'}`}>Standard</span>
                <span className="text-[11px] text-zinc-400 font-['Inter']">90% Speed</span>
              </div>
              <div
                onClick={() => handleQualityChange('PRECISION')}
                className={`p-3 rounded border flex items-center justify-between cursor-pointer transition-colors ${
                  qualityPreset === 'PRECISION'
                    ? 'border-white bg-[#000000]'
                    : 'border-zinc-800 hover:border-zinc-700 bg-[#000000]'
                }`}
              >
                <span className={`text-xs font-['Space_Grotesk'] ${qualityPreset === 'PRECISION' ? 'text-white font-semibold' : 'text-zinc-400'}`}>Precision</span>
                <span className="text-[11px] text-zinc-400 font-['Inter']">50% Speed</span>
              </div>
            </div>
          </div>

          {/* INFILL DENSITY */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-medium">INFILL DENSITY</span>
            <div className="grid grid-cols-3 gap-2">
              <div
                onClick={() => handleInfillChange('DECATIORIVE_15')}
                className={`p-3 rounded border flex items-center justify-center cursor-pointer font-mono text-xs transition-colors ${
                  infillPreset === 'DECATIORIVE_15'
                    ? 'border-white bg-[#000000] text-white font-bold'
                    : 'border-zinc-800 hover:border-zinc-700 bg-[#000000] text-zinc-400'
                }`}
              >
                15%
              </div>
              <div
                onClick={() => handleInfillChange('STANDARD_25')}
                className={`p-3 rounded border flex items-center justify-center cursor-pointer font-mono text-xs transition-colors ${
                  infillPreset === 'STANDARD_25'
                    ? 'border-white bg-[#000000] text-white font-bold'
                    : 'border-zinc-800 hover:border-zinc-700 bg-[#000000] text-zinc-400'
                }`}
              >
                25%
              </div>
              <div
                onClick={() => handleInfillChange('HEAVY_70')}
                className={`p-3 rounded border flex items-center justify-center cursor-pointer font-mono text-xs transition-colors ${
                  infillPreset === 'HEAVY_70'
                    ? 'border-white bg-[#000000] text-white font-bold'
                    : 'border-zinc-800 hover:border-zinc-700 bg-[#000000] text-zinc-400'
                }`}
              >
                70%
              </div>
            </div>
          </div>

          {/* FILAMENT */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-medium">FILAMENT</span>
            <div className="grid grid-cols-2 gap-2">
              <div
                onClick={() => setColor('WHITE')}
                className={`p-3 rounded border flex items-center gap-2 cursor-pointer transition-colors ${
                  color === 'WHITE' ? 'border-white bg-[#000000]' : 'border-zinc-800 hover:border-zinc-700 bg-[#000000]'
                }`}
              >
                <div className="w-3 h-3 rounded-full bg-white border border-zinc-400 flex items-center justify-center">
                  {color === 'WHITE' && <div className="w-1.5 h-1.5 rounded-full bg-black"></div>}
                </div>
                <span className={`text-xs ${color === 'WHITE' ? 'text-white font-semibold' : 'text-zinc-400'}`}>White</span>
              </div>
              <div
                onClick={() => setColor('BLACK')}
                className={`p-3 rounded border flex items-center gap-2 cursor-pointer transition-colors ${
                  color === 'BLACK' ? 'border-white bg-[#000000]' : 'border-zinc-800 hover:border-zinc-700 bg-[#000000]'
                }`}
              >
                <div className="w-3 h-3 rounded-full bg-black border border-zinc-600 flex items-center justify-center">
                  {color === 'BLACK' && <div className="w-1.5 h-1.5 rounded-full bg-white"></div>}
                </div>
                <span className={`text-xs ${color === 'BLACK' ? 'text-white font-semibold' : 'text-zinc-400'}`}>Black</span>
              </div>
            </div>
          </div>

          {/* DELIVERY */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-medium">DELIVERY</span>
            {isCollege ? (
              <div className="border border-white p-3 rounded flex items-center justify-between bg-[#000000]">
                <span className="text-xs text-white font-semibold">Lab Pickup</span>
                <span className="text-[10px] font-mono text-emerald-400">FREE</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div
                  onClick={() => setDeliveryType('LAB_PICKUP')}
                  className={`p-3 rounded border flex items-center justify-between cursor-pointer transition-colors ${
                    deliveryType === 'LAB_PICKUP' ? 'border-white bg-[#000000]' : 'border-zinc-800 hover:border-zinc-700 bg-[#000000]'
                  }`}
                >
                  <span className={`text-xs ${deliveryType === 'LAB_PICKUP' ? 'text-white font-semibold' : 'text-zinc-400'}`}>Lab Pickup</span>
                </div>
                <div
                  onClick={() => setDeliveryType('PAN_INDIA_SHIPPING')}
                  className={`p-3 rounded border flex items-center justify-between cursor-pointer transition-colors ${
                    deliveryType === 'PAN_INDIA_SHIPPING' ? 'border-white bg-[#000000]' : 'border-zinc-800 hover:border-zinc-700 bg-[#000000]'
                  }`}
                >
                  <span className={`text-xs ${deliveryType === 'PAN_INDIA_SHIPPING' ? 'text-white font-semibold' : 'text-zinc-400'}`}>PAN India</span>
                </div>
              </div>
            )}
          </div>

          {/* Calculation Technical Invoice Summary */}
          {slicing ? (
            <div className="p-5 bg-black rounded-md border border-zinc-800 flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-zinc-700 border-t-white rounded-full animate-spin" />
              <span className="text-xs text-zinc-400 font-mono">Computing mesh geometry weight...</span>
            </div>
          ) : sliceData ? (
            <div className="bg-black border border-zinc-800 rounded-md p-5 text-sm">
              <h4 className="text-xs uppercase tracking-widest text-zinc-500 font-mono mb-4">ESTIMATE BREAKDOWN</h4>
              
              <div className="space-y-2.5">
                {/* Row 1: Model Weight */}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white font-medium">Model Weight</span>
                  <span className="text-white font-mono">{(sliceData.calculated_weight_grams * 0.83).toFixed(1)} g</span>
                </div>

                {/* Row 2: Support & Raft Weight */}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white font-medium">Support & Raft Weight</span>
                  <span className="text-white font-mono">+ {(sliceData.calculated_weight_grams * 0.17).toFixed(1)} g</span>
                </div>

                {/* Row 3 (Highlight): Total Billable Weight */}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white font-bold">Total Billable Weight</span>
                  <span className="text-white font-bold font-mono">{sliceData.calculated_weight_grams} g</span>
                </div>

                {/* Row 4: Estimated Print Time */}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white font-medium">Estimated Print Time</span>
                  <span className="text-white font-mono">{Math.round(sliceData.estimated_print_time_seconds / 60)} mins</span>
                </div>

                {/* Row 5: Selected Rate */}
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white font-medium">Selected Rate ({qualityPreset === 'PRECISION' ? 'Precision' : 'Standard'})</span>
                  <span className="text-white font-mono">₹{qualityPreset === 'PRECISION' ? '8' : '6'} / g</span>
                </div>

                {/* Row 6: Delivery */}
                <div className="flex justify-between items-center text-sm">
                  <span className={deliveryType === 'PAN_INDIA_SHIPPING' ? 'text-white font-medium' : 'text-zinc-500 font-medium'}>
                    Delivery ({deliveryType === 'PAN_INDIA_SHIPPING' ? 'PAN India' : 'Lab Pickup'})
                  </span>
                  <span className={deliveryType === 'PAN_INDIA_SHIPPING' ? 'text-white font-mono' : 'text-zinc-500 font-mono'}>
                    ₹{deliveryType === 'PAN_INDIA_SHIPPING' ? '120' : '0'}
                  </span>
                </div>
              </div>

              {/* Total Section */}
              <div className="border-t border-dashed border-zinc-800 my-4" />

              <div className="flex justify-between items-baseline">
                <span className="text-white font-medium text-base font-['Space_Grotesk']">Total Payable</span>
                <span className="text-white font-mono text-lg font-bold">₹{sliceData.print_cost}</span>
              </div>
            </div>
          ) : null}

          {/* CTA Action */}
          <div className="mt-auto pt-6">
            {!isProfileComplete ? (
              <a
                href="/onboarding"
                className="w-full bg-zinc-900 border border-zinc-800 text-zinc-300 font-mono text-xs uppercase py-3.5 rounded-md flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors"
              >
                <span>Complete Profile to Order</span>
              </a>
            ) : (
              <button
                type="button"
                disabled={!file || slicing || !sliceData}
                onClick={() => setIsCheckoutOpen(true)}
                className="w-full bg-[#27272a] hover:bg-zinc-700 text-white font-['Space_Grotesk'] font-bold text-xs uppercase tracking-wider py-4 rounded-md flex items-center justify-center gap-2 disabled:opacity-30 disabled:hover:bg-[#27272a] transition-colors"
              >
                <span>CONFIRM ORDER</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* CHECKOUT MODAL */}
      {isCheckoutOpen && sliceData && profile && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-black max-w-md w-full p-6 rounded-md border border-zinc-800 space-y-5 relative">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-['Space_Grotesk'] text-lg font-bold text-white">Technical Order Invoice</h3>
              <button onClick={() => setIsCheckoutOpen(false)} className="text-zinc-500 hover:text-white">✕</button>
            </div>

            <div className="bg-black p-4 rounded-md border border-zinc-800 space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-zinc-500">Contact:</span>
                <strong className="text-white">{profile.first_name} {profile.last_name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">WhatsApp:</span>
                <strong className="text-white font-mono">{profile.whatsapp_number}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Delivery:</span>
                <strong className="text-white">{deliveryType === 'PAN_INDIA_SHIPPING' ? 'PAN India Shipping' : 'Robotics Lab Pickup'}</strong>
              </div>
            </div>

            {/* Modal Technical Invoice Breakdown */}
            <div className="bg-black border border-zinc-800 rounded-md p-4 text-xs space-y-2">
              <h4 className="text-[11px] uppercase tracking-widest text-zinc-500 font-mono mb-2">ESTIMATE BREAKDOWN</h4>
              
              <div className="flex justify-between text-white font-medium">
                <span>Model Weight</span>
                <span className="text-white font-mono">{(sliceData.calculated_weight_grams * 0.83).toFixed(1)} g</span>
              </div>
              <div className="flex justify-between text-white font-medium">
                <span>Support & Raft Weight</span>
                <span className="text-white font-mono">+ {(sliceData.calculated_weight_grams * 0.17).toFixed(1)} g</span>
              </div>
              <div className="flex justify-between text-white font-bold">
                <span>Total Billable Weight</span>
                <span className="text-white font-bold font-mono">{sliceData.calculated_weight_grams} g</span>
              </div>
              <div className="flex justify-between text-white font-medium">
                <span>Estimated Print Time</span>
                <span className="text-white font-mono">{Math.round(sliceData.estimated_print_time_seconds / 60)} mins</span>
              </div>
              <div className="flex justify-between text-white font-medium">
                <span>Selected Rate ({qualityPreset === 'PRECISION' ? 'Precision' : 'Standard'})</span>
                <span className="text-white font-mono">₹{qualityPreset === 'PRECISION' ? '8' : '6'} / g</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className={deliveryType === 'PAN_INDIA_SHIPPING' ? 'text-white font-medium' : 'text-zinc-500 font-medium'}>
                  Delivery ({deliveryType === 'PAN_INDIA_SHIPPING' ? 'PAN India' : 'Lab Pickup'})
                </span>
                <span className={deliveryType === 'PAN_INDIA_SHIPPING' ? 'text-white font-mono' : 'text-zinc-500 font-mono'}>
                  ₹{deliveryType === 'PAN_INDIA_SHIPPING' ? '120' : '0'}
                </span>
              </div>

              <div className="border-t border-dashed border-zinc-800 my-3" />

              <div className="flex justify-between items-baseline">
                <span className="text-white font-medium text-sm font-['Space_Grotesk']">Total Payable</span>
                <span className="text-white font-mono text-base font-bold">₹{sliceData.print_cost}</span>
              </div>
            </div>

            {checkoutError && (
              <div className="p-3 bg-black border border-zinc-800 text-zinc-400 text-xs rounded-md">
                {checkoutError}
              </div>
            )}

            <button
              type="button"
              disabled={submittingOrder}
              onClick={handlePlaceOrder}
              className="w-full py-3.5 rounded-md font-mono text-xs uppercase bg-white text-black font-bold hover:bg-zinc-200 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {submittingOrder ? 'Submitting Order...' : 'Submit Order'}
            </button>
          </div>
        </div>
      )}

    </div>
  );
}


