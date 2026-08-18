'use client';

import { useState, useEffect } from 'react';
import { PricingSettings, Printer, Order } from '@/lib/supabase/types';
import { createClient } from '@/lib/supabase/client';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<'pending' | 'queue' | 'history' | 'pricing' | 'printers'>('queue');
  const [orders, setOrders] = useState<Order[]>([]);
  const [printers, setPrinters] = useState<Printer[]>([
    { id: 1, name: 'Bambu Lab P1S #1', is_active: true, current_order_id: null },
    { id: 2, name: 'Bambu Lab P1S #2', is_active: true, current_order_id: null },
    { id: 3, name: 'Bambu Lab P1S #3', is_active: true, current_order_id: null },
  ]);

  const [pricingSettings, setPricingSettings] = useState<PricingSettings>({
    id: 1,
    college_normal_rate: 4.0,
    college_precision_rate: 6.0,
    external_normal_rate: 6.0,
    external_precision_rate: 8.0,
    min_order_fee: 30.0,
  });

  const [loading, setLoading] = useState(true);
  const [editingPriceOrder, setEditingPriceOrder] = useState<Order | null>(null);
  const [adjustedWeight, setAdjustedWeight] = useState<number>(0);
  const [adjustedCost, setAdjustedCost] = useState<number>(0);

  const fetchAdminData = async () => {
    try {
      const res = await fetch('/api/admin/orders', {
        headers: { 'x-admin-secret': 'dev-admin-secret-key' },
      });
      const data = await res.json();
      if (Array.isArray(data?.orders)) {
        const sortedOldestFirst = [...data.orders].sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        setOrders(sortedOldestFirst);
      }
    } catch (err) {
      console.error('Failed to fetch admin orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleApproveOrder = async (orderId: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': 'dev-admin-secret-key',
        },
        body: JSON.stringify({
          adjusted_weight_grams: adjustedWeight || undefined,
          adjusted_print_cost: adjustedCost || undefined,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setEditingPriceOrder(null);
        fetchAdminData();
      }
    } catch (err: any) {
      console.error('Approval failed:', err);
    }
  };

  const handleUpdateStatus = async (orderId: string, newStatus: string, printerId?: number) => {
    // Optimistic UI state update
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus as any } : o))
    );

    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': 'dev-admin-secret-key',
        },
        body: JSON.stringify({
          status: newStatus,
          assigned_printer_id: printerId,
        }),
      });

      const json = await res.json();
      if (json.success) {
        fetchAdminData();
      } else {
        console.error('Status update server note:', json.error || json.details);
      }
    } catch (err: any) {
      console.error('Status update failed:', err);
    }
  };

  const handleDownloadSTL = async (filePath: string, fileName: string) => {
    if (!filePath || filePath === '[DELETED_FOR_PRIVACY]') {
      alert("This file has been securely deleted from storage because the print is completed.");
      return;
    }
    
    try {
      const res = await fetch('/api/admin/download', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-secret': 'dev-admin-secret-key', // Ensure this matches your admin auth logic
        },
        body: JSON.stringify({ filePath }),
      });

      const result = await res.json();
      
      if (!res.ok || !result.success || !result.signedUrl) {
        alert(`Failed to generate download link: ${result.error || 'Unknown error'}`);
        return;
      }

      const link = document.createElement('a');
      link.href = result.signedUrl;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
      alert("An error occurred while initiating download.");
    }
  };

  const handleTogglePrinter = (id: number) => {
    setPrinters((prev) =>
      prev.map((p) => (p.id === id ? { ...p, is_active: !p.is_active } : p))
    );
  };

  const pendingOrders = orders.filter((o) => o.status === 'PENDING_ADMIN_APPROVAL');
  const activeQueueOrders = orders.filter((o) => ['QUEUED', 'PRINTING'].includes(o.status));
  const pastOrders = orders
    .filter((o) => ['COMPLETED', 'DELIVERED'].includes(o.status))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  // Sidebar Nav Items
  const navItems = [
    { id: 'queue', label: 'Active Queue', icon: 'format_list_bulleted' },
    { id: 'pending', label: 'Pending review', icon: 'assignment_late' },
    { id: 'history', label: 'Order History', icon: 'history' },
    { id: 'pricing', label: 'Rate & Settings', icon: 'tune' },
    { id: 'printers', label: 'Printer status', icon: 'print' },
  ];

  return (
    <div className="min-h-screen w-full bg-[#000000] text-white flex overflow-x-hidden font-['Inter',sans-serif]">
      {/* LEFT SIDEBAR CONTROL STRIP */}
      <aside className="w-16 md:w-20 bg-black border-r border-zinc-900 flex flex-col items-center py-6 gap-10 shrink-0 min-h-screen z-10">
        {/* Top Logo */}
        <div className="w-10 h-10 flex items-center justify-center">
          <img src="/vaj_com_logo.jpg" alt="VajraX Logo" className="w-full h-full object-contain" />
        </div>

        {/* 5 Navigation Icons */}
        <div className="flex flex-col items-center w-full space-y-6">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                title={item.label}
                className={`relative w-full h-12 flex items-center justify-center transition-colors group ${
                  isActive ? 'text-cyan-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                {/* Vertical Cyan Left Bar Indicator */}
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-cyan-400 rounded-r shadow-[0_0_8px_rgba(34,211,238,0.6)]" />
                )}
                <span className="material-symbols-outlined text-xl">{item.icon}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* MAIN WORKSPACE CONTENT */}
      <main className="flex-1 p-8 md:p-12 overflow-y-auto bg-dot-pattern min-h-screen flex flex-col">

        {/* TAB 1: PENDING REVIEW */}
        {activeTab === 'pending' && (
          <div className="space-y-6">
            <h2 className="text-xs uppercase tracking-widest text-zinc-500 font-mono">
              REQUIRES MANUAL APPROVAL
            </h2>

            {pendingOrders.length === 0 ? (
              <div className="w-full flex justify-center py-12">
                <div className="border border-dashed border-zinc-800 rounded bg-[#000000] p-16 flex flex-col items-center justify-center text-center space-y-3 max-w-xl w-full">
                  <div className="w-10 h-10 rounded-full border border-zinc-700 flex items-center justify-center text-zinc-400 mb-1">
                    <span className="material-symbols-outlined text-lg">check</span>
                  </div>
                  <h3 className="text-white font-bold text-base">No pending orders.</h3>
                  <p className="text-zinc-500 text-xs">All models fit standard build envelopes.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {pendingOrders.map((order: any) => (
                  <div key={order.id} className="bg-black border border-zinc-800 rounded-md p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                      <div>
                        <span className="text-xs text-zinc-500 font-mono">ORDER #{order.id.slice(0, 8)}</span>
                        <h3 className="text-base font-bold text-white mt-0.5">{order.stl_file_name}</h3>
                        <p className="text-xs text-zinc-400 mt-1">Customer WhatsApp: <span className="font-mono text-white">{order.contact_whatsapp}</span></p>
                      </div>
                      <span className="px-3 py-1 bg-zinc-900 text-zinc-300 border border-zinc-800 rounded-md text-xs font-mono self-start sm:self-auto">
                        PENDING APPROVAL
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                      <div>
                        <span className="text-zinc-500 block">File Size</span>
                        <strong className="text-white">{order.file_size_mb} MB</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Weight</span>
                        <strong className="text-white">{order.calculated_weight_grams} g</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Type</span>
                        <strong className="text-white">{order.customer_type}</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Cost</span>
                        <strong className="text-white font-bold">₹{order.total_price}</strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {order.stl_signed_download_url && (
                        <a
                          href={order.stl_signed_download_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-md text-xs font-mono bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-800 transition-colors flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-sm">download</span>
                          <span>Download STL</span>
                        </a>
                      )}

                      <button
                        onClick={() => {
                          setEditingPriceOrder(order);
                          setAdjustedWeight(order.calculated_weight_grams);
                          setAdjustedCost(order.print_cost);
                        }}
                        className="px-4 py-2 rounded-md text-xs font-mono bg-white text-black font-bold hover:bg-zinc-200 transition-colors"
                      >
                        Adjust & Approve Order
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ACTIVE QUEUE */}
        {activeTab === 'queue' && (
          <div className="space-y-6">
            <h2 className="text-xs uppercase tracking-widest text-zinc-500 font-mono">
              ACTIVE PRINT QUEUE
            </h2>

            {activeQueueOrders.length === 0 ? (
              <div className="w-full flex justify-center py-12">
                <div className="border border-dashed border-zinc-800 rounded bg-[#000000] p-16 flex flex-col items-center justify-center text-center space-y-3 max-w-xl w-full">
                  <div className="w-10 h-10 rounded-full border border-zinc-700 flex items-center justify-center text-zinc-400 mb-1">
                    <span className="material-symbols-outlined text-lg">inbox</span>
                  </div>
                  <h3 className="text-white font-bold text-base font-['Inter']">No active queue.</h3>
                  <p className="text-zinc-500 text-xs font-['Inter']">No orders currently queued or printing.</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {activeQueueOrders.map((order: any) => (
                  <div key={order.id} className="bg-black border border-zinc-800 rounded-md p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                      <div>
                        <span className="text-xs text-zinc-500 font-mono">ORDER #{order.id.slice(0, 8)}</span>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          <h3 className="text-base font-bold text-white">{order.resolved_customer_name || 'Unknown Customer'}</h3>
                          <span className="text-sm text-zinc-400 break-all">{order.stl_file_name}</span>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-md text-xs font-mono border self-start sm:self-auto font-semibold uppercase ${
                          order.status === 'QUEUED'
                            ? 'bg-blue-950/80 text-blue-400 border-blue-800/80'
                            : order.status === 'PRINTING'
                            ? 'bg-amber-950/80 text-amber-300 border-amber-800/80'
                            : 'bg-zinc-900 text-zinc-300 border-zinc-800'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
                      <div>
                        <span className="text-zinc-500 block">Printer</span>
                        <strong className="text-white">
                          {printers.find((p) => p.id === order.assigned_printer_id)?.name || 'Unassigned'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Weight</span>
                        <strong className="text-white">{order.calculated_weight_grams} g</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Preset</span>
                        <strong className="text-white">{order.color} ({order.quality_preset})</strong>
                      </div>
                      <div>
                        <span className="text-zinc-500 block">Price</span>
                        <strong className="text-white font-bold">₹{order.total_price}</strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {order.stl_file_path !== '[DELETED_FOR_PRIVACY]' && (
                        <button
                          onClick={() => handleDownloadSTL(order.stl_file_path, order.stl_file_name)}
                          className="px-4 py-2 rounded-md text-xs font-mono bg-blue-950/80 hover:bg-blue-900 text-blue-300 border border-blue-800/80 transition-colors flex items-center gap-1.5 font-semibold"
                        >
                          <span className="material-symbols-outlined text-sm">download</span>
                          <span>Download STL</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleUpdateStatus(order.id, 'PRINTING', 1)}
                        disabled={order.status === 'PRINTING'}
                        className="px-4 py-2 rounded-md text-xs font-mono bg-white text-black font-bold hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Start PRINTING
                      </button>

                      <button
                        onClick={() => handleUpdateStatus(order.id, 'COMPLETED')}
                        className="px-4 py-2 rounded-md text-xs font-mono bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/80 transition-colors flex items-center gap-1.5 font-semibold"
                      >
                        <span>✓ Mark COMPLETED</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs uppercase tracking-widest text-zinc-500 font-mono">
                PAST ORDERS HISTORY
              </h2>
              <span className="text-xs font-mono text-zinc-500">
                TOTAL PAST ORDERS: {pastOrders.length}
              </span>
            </div>

            {pastOrders.length === 0 ? (
              <div className="w-full flex justify-center py-12">
                <div className="border border-dashed border-zinc-800 rounded bg-[#000000] p-16 flex flex-col items-center justify-center text-center space-y-3 max-w-xl w-full">
                  <div className="w-10 h-10 rounded-full border border-zinc-700 flex items-center justify-center text-zinc-400 mb-1">
                    <span className="material-symbols-outlined text-lg">history</span>
                  </div>
                  <h3 className="text-white font-bold text-base font-['Inter']">No past orders.</h3>
                  <p className="text-zinc-500 text-xs font-['Inter']">Completed and delivered orders will appear here.</p>
                </div>
              </div>
            ) : (
              <div className="w-full bg-black border border-zinc-800 rounded-lg overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-800 bg-[#080808] text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                        <th className="py-4 px-6 font-medium">STL File Name</th>
                        <th className="py-4 px-6 font-medium">Customer Name</th>
                        <th className="py-4 px-6 font-medium">Contact</th>
                        <th className="py-4 px-6 font-medium">Order Date</th>
                        <th className="py-4 px-6 font-medium">Completion Date</th>
                        <th className="py-4 px-6 font-medium">Status</th>
                        <th className="py-4 px-6 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900 text-xs font-mono">
                      {pastOrders.map((order) => {
                        const customerName = (order as any).resolved_customer_name
                          || order.customer_name
                          || (order.customer_type === 'COLLEGE' ? 'Campus Student' : 'External Customer');
                        const contactNumber = order.contact_whatsapp || order.shipping_address?.phone || 'N/A';

                        const orderDate = new Date(order.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        });

                        const completionDate = order.completed_at
                          ? new Date(order.completed_at).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : orderDate;

                        const isCompleted = order.status === 'COMPLETED';
                        const isDelivered = order.status === 'DELIVERED';

                        return (
                          <tr key={order.id} className="hover:bg-zinc-950/60 transition-colors">
                            {/* 1. STL FILE NAME */}
                            <td className="py-4 px-6">
                              <div className="flex flex-col space-y-0.5">
                                <span className="text-white font-bold text-sm">
                                  {order.stl_file_name}
                                </span>
                                <span className="text-[10px] text-zinc-500 font-mono">
                                  ORDER #{order.id.slice(0, 8)}
                                </span>
                              </div>
                            </td>

                            {/* 2. CUSTOMER NAME (First + Last Name) */}
                            <td className="py-4 px-6 text-zinc-200 font-semibold">
                              {customerName}
                            </td>

                            {/* 3. CONTACT */}
                            <td className="py-4 px-6 text-zinc-300 font-mono">
                              <div className="flex items-center gap-1.5">
                                <span className="text-emerald-400 text-xs">💬</span>
                                <span>{contactNumber}</span>
                              </div>
                            </td>

                            {/* 4. ORDER DATE */}
                            <td className="py-4 px-6 text-zinc-400 font-mono">
                              {orderDate}
                            </td>

                            {/* 5. COMPLETION DATE */}
                            <td className="py-4 px-6 text-zinc-400 font-mono">
                              {completionDate}
                            </td>

                            {/* 6. STATUS */}
                            <td className="py-4 px-6">
                              {isCompleted && (
                                <span className="px-2.5 py-1 bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 rounded text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center gap-1">
                                  COMPLETED
                                </span>
                              )}
                              {isDelivered && (
                                <span className="px-2.5 py-1 bg-cyan-950/80 text-cyan-300 border border-cyan-800/80 rounded text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center gap-1">
                                  DELIVERED
                                </span>
                              )}
                            </td>

                            {/* 7. ACTIONS */}
                            <td className="py-4 px-6 text-right">
                              {isCompleted ? (
                                <button
                                  onClick={() => handleUpdateStatus(order.id, 'DELIVERED')}
                                  className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 rounded text-xs font-mono transition-colors font-medium"
                                >
                                  Mark DELIVERED
                                </button>
                              ) : (
                                <span className="text-zinc-500 text-xs font-mono">
                                  ✓ Delivered
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: RATE & SETTINGS */}
        {activeTab === 'pricing' && (
          <div className="space-y-6">
            <h2 className="text-xs uppercase tracking-widest text-zinc-500 font-mono">
              PRICING & LAB RATE MATRIX
            </h2>

            <div className="bg-black border border-zinc-800 rounded-md p-6 max-w-2xl space-y-6 font-mono text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 mb-1.5 uppercase">College Normal Rate (₹/g)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={pricingSettings.college_normal_rate}
                    onChange={(e) => setPricingSettings({ ...pricingSettings, college_normal_rate: parseFloat(e.target.value) })}
                    className="w-full bg-black border border-zinc-800 rounded-md px-3 py-2.5 text-white font-mono focus:border-zinc-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1.5 uppercase">College Precision Rate (₹/g)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={pricingSettings.college_precision_rate}
                    onChange={(e) => setPricingSettings({ ...pricingSettings, college_precision_rate: parseFloat(e.target.value) })}
                    className="w-full bg-black border border-zinc-800 rounded-md px-3 py-2.5 text-white font-mono focus:border-zinc-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1.5 uppercase">External Normal Rate (₹/g)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={pricingSettings.external_normal_rate}
                    onChange={(e) => setPricingSettings({ ...pricingSettings, external_normal_rate: parseFloat(e.target.value) })}
                    className="w-full bg-black border border-zinc-800 rounded-md px-3 py-2.5 text-white font-mono focus:border-zinc-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 mb-1.5 uppercase">External Precision Rate (₹/g)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={pricingSettings.external_precision_rate}
                    onChange={(e) => setPricingSettings({ ...pricingSettings, external_precision_rate: parseFloat(e.target.value) })}
                    className="w-full bg-black border border-zinc-800 rounded-md px-3 py-2.5 text-white font-mono focus:border-zinc-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-zinc-400 mb-1.5 uppercase">Minimum Order Fee (₹)</label>
                <input
                  type="number"
                  value={pricingSettings.min_order_fee}
                  onChange={(e) => setPricingSettings({ ...pricingSettings, min_order_fee: parseFloat(e.target.value) })}
                  className="w-full bg-black border border-zinc-800 rounded-md px-3 py-2.5 text-white font-mono focus:border-zinc-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                className="w-full py-3.5 rounded-md bg-white text-black font-bold uppercase font-mono hover:bg-zinc-200 transition-colors"
              >
                Save Rate Settings
              </button>
            </div>
          </div>
        )}

        {/* TAB 5: PRINTER STATUS */}
        {activeTab === 'printers' && (
          <div className="space-y-6">
            <h2 className="text-xs uppercase tracking-widest text-zinc-500 font-mono">
              PRINTER FLEET STATUS
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {printers.map((printer) => {
                const isOccupied = printer.is_active && printer.current_order_id;
                const statusColor = !printer.is_active ? 'text-zinc-600' : isOccupied ? 'text-red-400' : 'text-cyan-400';
                const dotColor = !printer.is_active ? 'bg-zinc-700' : isOccupied ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]' : 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]';
                const statusText = !printer.is_active ? 'Maintenance / Offline' : isOccupied ? 'Printing (Occupied)' : 'Online & Ready';

                return (
                <div key={printer.id} className="bg-black border border-zinc-800 rounded-md p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-white text-base font-['Space_Grotesk']">{`Printer ${printer.id}`}</h3>
                    <span className={`w-2.5 h-2.5 rounded-full ${dotColor}`} />
                  </div>

                  <div className="text-xs font-mono text-zinc-400">
                    Status: <strong className={statusColor}>{statusText}</strong>
                  </div>

                  <button
                    onClick={() => handleTogglePrinter(printer.id)}
                    className="w-full py-2.5 rounded-md text-xs font-mono uppercase bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white hover:border-zinc-600 transition-colors"
                  >
                    {printer.is_active ? 'Take Printer Offline' : 'Set Printer Active'}
                  </button>
                </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* ADJUSTMENT MODAL */}
      {editingPriceOrder && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-black max-w-md w-full p-6 rounded-md border border-zinc-800 space-y-4 relative">
            <h3 className="font-['Space_Grotesk'] text-base font-bold text-white">
              Adjust Weight & Price for Order #{editingPriceOrder.id.slice(0, 8)}
            </h3>

            <div className="space-y-3 font-mono text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Adjusted Weight (grams)</label>
                <input
                  type="number"
                  value={adjustedWeight}
                  onChange={(e) => setAdjustedWeight(parseFloat(e.target.value))}
                  className="w-full bg-black border border-zinc-800 rounded-md px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-zinc-400 mb-1">Adjusted Print Cost (₹)</label>
                <input
                  type="number"
                  value={adjustedCost}
                  onChange={(e) => setAdjustedCost(parseFloat(e.target.value))}
                  className="w-full bg-black border border-zinc-800 rounded-md px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setEditingPriceOrder(null)}
                className="flex-1 py-2.5 rounded-md border border-zinc-800 text-xs font-mono text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => handleApproveOrder(editingPriceOrder.id)}
                className="flex-1 py-2.5 rounded-md bg-white text-black font-bold text-xs font-mono uppercase hover:bg-zinc-200"
              >
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
