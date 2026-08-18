'use client';

import { useState, useEffect } from 'react';

interface OrderTrackerData {
  success: boolean;
  order_id: string;
  status: string;
  details?: string;
  queue_position?: number;
  formatted_position?: string;
  assigned_printer_id?: number;
  assigned_printer_name?: string;
  estimated_start_time?: string;
  estimated_completion_time?: string;
  wait_time_seconds?: number;
  formatted_wait_time?: string;
  target_order?: any;
  anonymized_active_queue?: Array<{
    queue_position: number;
    order_id: string;
    status: string;
    assigned_printer_id: number | null;
    estimated_print_time_seconds: number;
    quality_preset: string;
    color: string;
  }>;
}

export default function OrderTrackerPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<OrderTrackerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  const fetchTrackerData = async () => {
    try {
      const res = await fetch(`/api/queue/tracker?orderId=${params.id}`);
      const json = await res.json();

      if (!res.ok || !json.success) {
        const errorMsg = json.details 
          ? `${json.error || 'Order tracking details not found.'} Details: ${json.details}`
          : (json.error || 'Order tracking details not found.');
        throw new Error(errorMsg);
      }

      setData(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrackerData();
    const interval = setInterval(fetchTrackerData, 10000); // Auto refresh every 10s
    return () => clearInterval(interval);
  }, [params.id]);

  // Set static print time (no ticking, no auto-complete)
  useEffect(() => {
    if (!data) return;

    if (data.status === 'COMPLETED' || data.status === 'DELIVERED') {
      setCountdown(0);
      return;
    }

    // Just show the static estimated print time
    setCountdown(data.target_order?.estimated_print_time_seconds || 0);
  }, [data?.status, data?.target_order?.estimated_print_time_seconds]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center gap-3 text-white font-mono">
        <div className="w-8 h-8 border-2 border-zinc-800 border-t-white rounded-full animate-spin" />
        <p className="text-xs text-zinc-500">Loading hardware node tracker...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4 selection:bg-zinc-800">
        <div className="max-w-md w-full bg-[#080808] border border-zinc-800 p-8 rounded-xl text-center space-y-4 font-mono">
          <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto text-zinc-400">
            ⚠️
          </div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">Order Not Found</h2>
          <p className="text-xs text-zinc-500">{error || 'Could not find matching order record.'}</p>
          {data?.details && (
            <p className="text-xs text-red-400 mt-2 bg-red-950/20 p-2 rounded border border-red-900/50">
              {data.details}
            </p>
          )}
        </div>
      </div>
    );
  }

  const statusList = [
    { key: 'PENDING_ADMIN_APPROVAL', label: 'Placed' },
    { key: 'AWAITING_PAYMENT', label: 'Awaiting Payment' },
    { key: 'QUEUED', label: 'In Queue' },
    { key: 'PRINTING', label: 'Printing' },
    { key: 'COMPLETED', label: 'Ready / Shipped' },
    { key: 'DELIVERED', label: 'Delivered' },
  ];

  const isTerminalStatus = data.status === 'COMPLETED' || data.status === 'DELIVERED';

  let currentStatusIndex = statusList.findIndex((s) => s.key === data.status);
  // DELIVERED maps to the last step (all steps complete), unknown statuses default to In Queue
  if (currentStatusIndex === -1) {
    currentStatusIndex = isTerminalStatus ? statusList.length - 1 : 2;
  }

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return '--:--:--';
    try {
      const d = new Date(timeStr);
      return d.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return '--:--:--';
    }
  };

  const formatCountdownStr = (secs: number | null) => {
    if (secs === null) return '--:--:--';
    if (secs <= 0) return '00:00:00';
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  };

  const shortOrderId = data.order_id ? data.order_id.slice(0, 6).toUpperCase() : 'UNKNOWN';

  const handlePaymentRetry = async () => {
    try {
      let rzpOrderId = data?.target_order?.payment_order_id;
      let rzpKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';

      if (!rzpOrderId) {
        // Fetch or generate missing Razorpay Order ID
        const res = await fetch(`/api/orders/${params.id}/generate-payment`, { method: 'POST' });
        const result = await res.json();
        
        if (!res.ok || !result.success) {
          alert(`Failed to generate payment: ${result.error}`);
          return;
        }
        
        rzpOrderId = result.payment_order_id;
        rzpKeyId = result.razorpay_key_id;
      }

      const options = {
        key: rzpKeyId,
        amount: Math.round((data?.target_order?.total_price || 0) * 100),
        currency: "INR",
        name: "VajraX 3D Printing",
        description: "Order Payment",
        order_id: rzpOrderId,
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
            
            if (verifyRes.ok) {
              window.location.reload();
            } else {
              alert('Payment verification failed. Please contact support.');
            }
          } catch (err) {
            alert('Payment verification error.');
          }
        },
        theme: {
          color: "#00E5FF"
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err) {
      alert("An unexpected error occurred while initiating payment.");
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white font-['Inter',sans-serif] selection:bg-zinc-800 py-10 px-6 lg:px-12">
      {/* Dynamic Razorpay checkout script */}
      <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
      
      <div className="max-w-6xl mx-auto space-y-10">

        {/* 1. TOP HEADER SECTION (Matching Image 2) */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-mono text-zinc-500 uppercase tracking-widest block">
                ORDER #{shortOrderId}
              </span>
              <div className="flex items-center gap-4 mt-1">
                <h1 className="text-3xl font-extrabold text-white tracking-tight font-['Space_Grotesk',sans-serif]">
                  Print Tracker
                </h1>
                {data.status === 'AWAITING_PAYMENT' && (
                  <button 
                    onClick={handlePaymentRetry}
                    className="bg-cyan-400 hover:bg-cyan-300 text-black font-bold text-xs uppercase tracking-wider px-4 py-2 rounded-md shadow-[0_0_15px_rgba(34,211,238,0.4)] transition-all"
                  >
                    Pay Now (₹{data.target_order?.total_price})
                  </button>
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Real-time hardware status and queue position.
              </p>
            </div>

            {/* Status Pill Badge */}
            <div className="flex items-center">
              <div className={`px-3.5 py-1.5 rounded-md text-xs font-mono flex items-center gap-2 border ${
                data.status === 'QUEUED'
                  ? 'bg-blue-950/80 text-blue-400 border-blue-800/80'
                  : data.status === 'PRINTING'
                  ? 'bg-amber-950/80 text-amber-300 border-amber-800/80'
                  : data.status === 'DELIVERED'
                  ? 'bg-cyan-950/80 text-cyan-300 border-cyan-800/80'
                  : data.status === 'COMPLETED'
                  ? 'bg-emerald-950/80 text-emerald-400 border-emerald-800/80'
                  : 'bg-zinc-950 text-white border-zinc-800'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  data.status === 'QUEUED'
                    ? 'bg-blue-400 animate-pulse'
                    : data.status === 'PRINTING'
                    ? 'bg-amber-400 animate-pulse'
                    : data.status === 'DELIVERED'
                    ? 'bg-cyan-400'
                    : data.status === 'COMPLETED'
                    ? 'bg-emerald-400'
                    : 'bg-white'
                }`} />
                <span className="font-semibold uppercase">{data.status.replace(/_/g, ' ')}</span>
              </div>
            </div>
          </div>

          <div className="border-b border-zinc-900 pt-2" />
        </div>

        {/* 2. 5-CHECKPOINT HORIZONTAL PIPELINE BAR (Matching Image 2) */}
        <div className="overflow-x-auto pb-2">
          <div className="flex items-center justify-between min-w-[700px] w-full">
            {statusList.map((step, idx) => {
              const isFinished = idx < currentStatusIndex;
              const isCurrent = idx === currentStatusIndex;

              return (
                <div key={step.key} className="flex items-center flex-1 last:flex-none">
                  {/* Node + Label Container */}
                  <div className="flex items-center gap-2.5">
                    {/* Circle Node */}
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono transition-all shrink-0 ${
                        isFinished
                          ? 'bg-white text-black font-bold'
                          : isCurrent
                          ? 'border-2 border-white bg-black ring-4 ring-white/10 text-white font-bold'
                          : 'border border-zinc-800 bg-zinc-950 text-zinc-600 text-[10px]'
                      }`}
                    >
                      {isFinished ? (
                        <svg className="w-3.5 h-3.5 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      ) : isCurrent ? (
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                      ) : (
                        <span className="opacity-40">{idx + 1}</span>
                      )}
                    </div>

                    {/* Label */}
                    <span
                      className={`text-xs font-mono font-medium whitespace-nowrap ${
                        isCurrent
                          ? 'text-white font-bold'
                          : isFinished
                          ? 'text-zinc-300'
                          : 'text-zinc-600'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>

                  {/* Dashed Connecting Line */}
                  {idx < statusList.length - 1 && (
                    <div className="flex-1 mx-4 border-t border-dashed border-zinc-800/80" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. TWO COLUMN MAIN CONTENT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">

          {/* LEFT CARD: QUEUE POSITION or COMPLETION STATUS */}
          <div className="bg-[#080808] border border-zinc-800/80 p-6 rounded-xl space-y-6">
            {isTerminalStatus ? (
              /* COMPLETED / DELIVERED — show completion card instead of queue position */
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    data.status === 'DELIVERED' ? 'bg-cyan-950 border border-cyan-800' : 'bg-emerald-950 border border-emerald-800'
                  }`}>
                    <svg className={`w-5 h-5 ${ data.status === 'DELIVERED' ? 'text-cyan-400' : 'text-emerald-400' }`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <p className={`text-sm font-bold font-mono uppercase tracking-wider ${ data.status === 'DELIVERED' ? 'text-cyan-300' : 'text-emerald-400' }`}>
                      {data.status === 'DELIVERED' ? 'Order Delivered' : 'Print Complete'}
                    </p>
                    <p className="text-xs text-zinc-500 font-mono mt-0.5">
                      {data.status === 'DELIVERED'
                        ? 'Your order has been delivered. Thank you!'
                        : 'Your print is done and ready for pickup.'}
                    </p>
                  </div>
                </div>
                <div className="border-b border-zinc-900" />
                <div className="space-y-3 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500 uppercase tracking-wider">ORDER ID</span>
                    <span className="text-white font-semibold">#{shortOrderId}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500 uppercase tracking-wider">STATUS</span>
                    <span className={`font-bold uppercase ${ data.status === 'DELIVERED' ? 'text-cyan-300' : 'text-emerald-400' }`}>
                      {data.status}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* ACTIVE — show queue position and schedule */
              <>
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold font-mono text-white tracking-tight">
                      #{data.queue_position || 1}
                    </span>
                    <span className="text-zinc-400 font-mono text-sm font-medium">in line</span>
                  </div>
                  <div className="border-b border-zinc-900 mt-4" />
                </div>
                <div className="space-y-4 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500 uppercase tracking-wider">EST. START</span>
                    <span className="text-white font-semibold">
                      {data.status === 'PRINTING' 
                        ? 'Printing in progress' 
                        : (data.status === 'QUEUED' && data.wait_time_seconds != null && data.wait_time_seconds <= 0)
                          ? 'Starting soon...'
                          : formatTime(data.estimated_start_time)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-500 uppercase tracking-wider">EST. PRINT TIME</span>
                    <span className="text-white font-semibold font-mono">
                      {Math.ceil((data.target_order?.estimated_print_time_seconds || 0) / 60)} mins
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* RIGHT CARD: ACTIVE QUEUE or ORDER SUMMARY */}
          <div className="bg-[#080808] border border-zinc-800/80 p-6 rounded-xl space-y-4">
            <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-zinc-400">
              {isTerminalStatus ? 'ORDER SUMMARY' : 'ACTIVE QUEUE'}
            </h3>

            {isTerminalStatus ? (
              /* Show order summary instead of queue for completed/delivered orders */
              <div className="space-y-3 font-mono text-xs">
                {data.target_order && [
                  { label: 'FILE', value: data.target_order.stl_file_name || 'N/A' },
                  { label: 'WEIGHT', value: data.target_order.calculated_weight_grams ? `${data.target_order.calculated_weight_grams}g` : 'N/A' },
                  { label: 'PRICE', value: data.target_order.total_price ? `₹${data.target_order.total_price}` : 'N/A' },
                  { label: 'QUALITY', value: data.target_order.quality_preset?.replace(/_/g, ' ') || 'N/A' },
                  { label: 'COLOR', value: data.target_order.color || 'N/A' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between py-2 border-b border-zinc-900/80 last:border-0">
                    <span className="text-zinc-500 uppercase tracking-wider">{label}</span>
                    <span className="text-white font-semibold truncate max-w-[180px] text-right">{value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 font-mono text-xs">
                {data.anonymized_active_queue && data.anonymized_active_queue.length > 0 ? (
                  data.anonymized_active_queue.map((item) => {
                    const isUserOrder = item.order_id === data.order_id;
                    const mins = Math.round(item.estimated_print_time_seconds / 60);
                    return (
                      <div
                        key={item.order_id}
                        className={`p-3.5 rounded-lg border flex items-center justify-between transition-colors ${
                          isUserOrder
                            ? 'bg-zinc-900/90 border-zinc-700 text-white shadow-md'
                            : 'bg-zinc-950/80 border-zinc-800/80 text-zinc-400'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-white">#{item.queue_position}</span>
                          <span className="text-zinc-500">|</span>
                          <span className={isUserOrder ? 'text-white font-semibold' : 'text-zinc-300'}>
                            Order #{item.order_id.slice(0, 6)}
                          </span>
                          {isUserOrder && (
                            <span className="bg-white text-black text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">YOU</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-zinc-400">
                          <span>{mins} mins</span>
                          <span className="text-zinc-600">|</span>
                          <span className={`uppercase font-bold ${
                            item.status === 'QUEUED' ? 'text-blue-400'
                            : item.status === 'PRINTING' ? 'text-amber-300'
                            : 'text-zinc-400'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-6 text-center text-zinc-600 font-mono text-xs">
                    No active jobs in queue right now.
                  </div>
                )}
                {data.anonymized_active_queue && data.anonymized_active_queue.length > 3 && (
                  <p className="text-center text-xs font-mono text-zinc-600 pt-2">
                    + {data.anonymized_active_queue.length - 3} more in queue
                  </p>
                )}
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
