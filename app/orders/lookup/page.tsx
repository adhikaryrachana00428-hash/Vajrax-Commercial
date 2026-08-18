'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Order } from '@/lib/supabase/types';

export default function OrderHistoryDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string>('');
  const supabase = createClient();

  useEffect(() => {
    const fetchUserOrders = async () => {
      let uid = '';

      try {
        const { data } = await supabase.auth.getUser();
        if (data?.user?.id) {
          uid = data.user.id;
        }
      } catch {}

      if (!uid) {
        const match = document.cookie.match(/vajrax-mock-user=([^;]+)/);
        if (match) {
          try {
            const mockUser = JSON.parse(decodeURIComponent(match[1]));
            if (mockUser?.id) {
              uid = mockUser.id;
            }
          } catch {}
        }
      }

      setUserId(uid);

      if (uid) {
        try {
          const res = await fetch('/api/orders/user', {
            headers: {
              'x-dev-user-id': uid,
            },
          });
          const result = await res.json();
          if (result.success && Array.isArray(result.orders)) {
            const sorted = [...result.orders].sort(
              (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );
            setOrders(sorted);
          }
        } catch {}
      }

      setLoading(false);
    };

    fetchUserOrders();
  }, []);

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const getEstimatedDate = (createdStr: string, status: string) => {
    try {
      const d = new Date(createdStr);
      if (status === 'COMPLETED') return 'Completed';
      d.setDate(d.getDate() + 1);
      return `Est: ${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`;
    } catch {
      return 'Est: Next Day';
    }
  };

  const renderStatusBadge = (status: string, deliveryType: string) => {
    switch (status) {
      case 'DELIVERED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold border border-cyan-800/80 bg-cyan-950/80 text-cyan-300">
            <svg className="w-3.5 h-3.5 text-cyan-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            DELIVERED
          </span>
        );

      case 'PRINTING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold border border-amber-800/80 bg-amber-950/80 text-amber-300">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
            </span>
            PRINTING
          </span>
        );

      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold border border-emerald-800/80 bg-emerald-950/80 text-emerald-400">
            <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            READY FOR PICKUP
          </span>
        );

      case 'QUEUED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-semibold border border-blue-800/80 bg-blue-950/80 text-blue-400">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
            QUEUED FOR PRINTING
          </span>
        );

      case 'AWAITING_PAYMENT':
      case 'PENDING_ADMIN_APPROVAL':
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-mono font-medium border border-dashed border-zinc-600 bg-black text-zinc-400">
            {status === 'PENDING_ADMIN_APPROVAL' ? 'PENDING REVIEW' : 'AWAITING PAYMENT'}
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-zinc-800">
      {/* Background Subtle Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#18181b_1px,transparent_1px),linear-gradient(to_bottom,#18181b_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-40" />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* Top Header */}
        <div className="border-b border-zinc-800 pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-white">My Orders</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Track your recent 3D prints and estimated completion dates.
          </p>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-6 h-6 border-2 border-zinc-700 border-t-white rounded-full animate-spin mx-auto" />
            <p className="text-xs text-zinc-500 font-mono">Fetching print records...</p>
          </div>
        ) : orders.length === 0 ? (
          /* Empty State */
          <div className="py-24 text-center border border-dashed border-zinc-800 rounded-lg p-8 space-y-4">
            <div className="w-12 h-12 rounded-full border border-zinc-800 bg-zinc-950 flex items-center justify-center mx-auto text-zinc-500">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <div className="space-y-1">
              <p className="text-zinc-400 text-sm font-medium">No orders found.</p>
              <p className="text-zinc-500 text-xs">Upload an .stl file to start slicing.</p>
            </div>
            <Link
              href="/slicer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-mono font-medium border border-zinc-700 bg-black text-zinc-300 hover:border-zinc-500 hover:text-white transition-all"
            >
              <span>Go to Slicer Engine</span>
              <span>→</span>
            </Link>
          </div>
        ) : (
          /* Order History Table */
          <div className="border border-zinc-800 rounded-lg overflow-hidden bg-black">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 bg-zinc-950/60 text-xs font-mono text-zinc-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4 font-normal">File Name</th>
                    <th className="py-3.5 px-4 font-normal">Order Date</th>
                    <th className="py-3.5 px-4 font-normal">Price</th>
                    <th className="py-3.5 px-4 font-normal">Status</th>
                    <th className="py-3.5 px-4 font-normal">Delivery / ETA</th>
                    <th className="py-3.5 px-4 font-normal text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="group transition-colors hover:bg-zinc-900/50"
                    >
                      {/* File Name */}
                      <td className="py-4 px-4 font-medium text-white">
                        <div>
                          <span className="block font-medium text-white group-hover:text-zinc-200 transition-colors truncate max-w-[220px]">
                            {order.stl_file_name}
                          </span>
                          <span className="text-[11px] text-zinc-500 font-mono">
                            {order.calculated_weight_grams}g · {order.quality_preset}
                          </span>
                        </div>
                      </td>

                      {/* Order Date */}
                      <td className="py-4 px-4 text-sm text-zinc-500 font-mono whitespace-nowrap">
                        {formatDate(order.created_at)}
                      </td>

                      {/* Price */}
                      <td className="py-4 px-4 text-sm text-white font-mono font-bold whitespace-nowrap">
                        ₹{order.total_price || order.print_cost || 0}
                      </td>

                      {/* Status Badge */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {renderStatusBadge(order.status, order.delivery_type)}
                      </td>

                      {/* Delivery / ETA */}
                      <td className="py-4 px-4 text-sm text-zinc-400 font-mono whitespace-nowrap">
                        {getEstimatedDate(order.created_at, order.status)}
                      </td>

                      {/* Details Link */}
                      <td className="py-4 px-4 text-right whitespace-nowrap">
                        <Link
                          href={`/orders/${order.id}`}
                          className="text-xs font-mono text-zinc-400 hover:text-white transition-colors underline decoration-zinc-700 underline-offset-4"
                        >
                          View Status →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
