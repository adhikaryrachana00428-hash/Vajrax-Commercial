import { NextResponse } from 'next/server';
import { calculateQueueWaitTime } from '@/lib/queue-calculator';
import { createAdminClient } from '@/lib/supabase/admin';
import { Printer, Order } from '@/lib/supabase/types';

const DEFAULT_PRINTERS: Printer[] = [
  { id: 1, name: 'Bambu Lab P1S #1', is_active: true, current_order_id: null },
  { id: 2, name: 'Bambu Lab P1S #2', is_active: true, current_order_id: null },
  { id: 3, name: 'Bambu Lab P1S #3', is_active: true, current_order_id: null },
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetOrderId = searchParams.get('orderId');

    const adminSupabase = createAdminClient();

    // 1. Fetch active printers
    const { data: dbPrinters } = await adminSupabase.from('printers').select('*');
    const printers: Printer[] = dbPrinters && dbPrinters.length > 0 ? dbPrinters : DEFAULT_PRINTERS;

    // 2. Auto-complete PRINTING orders whose duration has elapsed
    const { data: printingOrders } = await adminSupabase
      .from('orders')
      .select('*')
      .eq('status', 'PRINTING');

    if (printingOrders && printingOrders.length > 0) {
      const now = Date.now();
      for (const pOrder of printingOrders) {
        const durationMs = (pOrder.estimated_print_time_seconds || 3600) * 1000;
        const startTime = pOrder.updated_at ? new Date(pOrder.updated_at).getTime() : new Date(pOrder.created_at).getTime();
        if (now >= startTime + durationMs) {
          await adminSupabase
            .from('orders')
            .update({ status: 'COMPLETED', stl_file_path: '[DELETED_FOR_PRIVACY]' })
            .eq('id', pOrder.id);

          if (pOrder.assigned_printer_id) {
            await adminSupabase
              .from('printers')
              .update({ current_order_id: null })
              .eq('id', pOrder.assigned_printer_id);
          }
        }
      }
    }

    // 3. Fetch all active orders ('PRINTING' and 'QUEUED')
    const { data: activeOrdersRaw } = await adminSupabase
      .from('orders')
      .select('*')
      .in('status', ['PRINTING', 'QUEUED'])
      .order('created_at', { ascending: true });

    const activeOrders: Order[] = activeOrdersRaw || [];

    // 3. Compute baseline queue state
    const queueState = calculateQueueWaitTime(printers, activeOrders, 3600);

    // Filter anonymized active queue list (masking user_id, contact info, shipping address)
    const anonymizedQueueList = activeOrders.map((o, idx) => ({
      queue_position: idx + 1,
      order_id: o.id,
      status: o.status,
      assigned_printer_id: o.assigned_printer_id,
      estimated_print_time_seconds: o.estimated_print_time_seconds,
      quality_preset: o.quality_preset,
      color: o.color,
    }));

    // 4. USER SPECIFIC ORDER TRACKING MODE
    if (targetOrderId) {
      // Fetch target order details
      const { data: targetOrder, error: orderFetchError } = await adminSupabase
        .from('orders')
        .select('id, status, delivery_type, assigned_printer_id, estimated_print_time_seconds, created_at, calculated_weight_grams, total_price, stl_file_name, quality_preset, color, payment_order_id')
        .eq('id', targetOrderId)
        .single();

      if (orderFetchError || !targetOrder) {
        console.error("Order fetch error in tracker:", orderFetchError);
        return NextResponse.json(
          { 
            error: `Order with ID "${targetOrderId}" not found.`,
            details: orderFetchError?.message || 'No target order returned'
          },
          { status: 404 }
        );
      }

      const effectiveStatus = (targetOrder.delivery_type === 'DELIVERED' || targetOrder.status === 'DELIVERED') ? 'DELIVERED' : targetOrder.status;

      // If order is not in active printing queue
      if (['PENDING_ADMIN_APPROVAL', 'AWAITING_PAYMENT', 'COMPLETED', 'DELIVERED', 'CANCELLED'].includes(effectiveStatus)) {
        return NextResponse.json({
          success: true,
          mode: 'USER_TRACKER',
          order_id: targetOrder.id,
          status: effectiveStatus,
          message: getStatusDescription(effectiveStatus),
          target_order: { ...targetOrder, status: effectiveStatus },
        });
      }

      // Calculate position for target order
      const targetIndex = activeOrders.findIndex((o) => o.id === targetOrderId);
      const positionInLine = targetIndex !== -1 ? targetIndex + 1 : queueState.queuePosition;

      // Re-run queue simulation up to target order
      const ordersAheadOfTarget = targetIndex !== -1 ? activeOrders.slice(0, targetIndex) : activeOrders;
      const targetJobCalculation = calculateQueueWaitTime(
        printers,
        ordersAheadOfTarget,
        targetOrder.estimated_print_time_seconds || 3600
      );

      let estimatedStartTime: Date;
      let estimatedCompletionTime: Date;
      let waitTimeSeconds = targetJobCalculation.waitTimeSeconds;

      if (targetOrder.status === 'PRINTING') {
        const now = new Date();
        // Calculate exact seconds elapsed since order creation
        const elapsedSecs = Math.floor((now.getTime() - new Date(targetOrder.created_at).getTime()) / 1000);
        estimatedStartTime = new Date(targetOrder.created_at);
        estimatedCompletionTime = new Date(estimatedStartTime.getTime() + (targetOrder.estimated_print_time_seconds || 3600) * 1000);
        waitTimeSeconds = 0;
      } else {
        estimatedStartTime = targetJobCalculation.estimatedStartTime;
        estimatedCompletionTime = new Date(estimatedStartTime.getTime() + (targetOrder.estimated_print_time_seconds || 3600) * 1000);
      }

      return NextResponse.json({
        success: true,
        mode: 'USER_TRACKER',
        order_id: targetOrder.id,
        status: targetOrder.status,
        queue_position: positionInLine,
        formatted_position: `Your order is #${positionInLine} in line`,
        assigned_printer_id: targetOrder.assigned_printer_id || targetJobCalculation.targetPrinterId,
        assigned_printer_name: targetJobCalculation.targetPrinterName,
        estimated_start_time: estimatedStartTime.toISOString(),
        estimated_completion_time: estimatedCompletionTime.toISOString(),
        wait_time_seconds: waitTimeSeconds,
        formatted_wait_time: targetOrder.status === 'PRINTING' ? '0 hrs 0 mins' : targetJobCalculation.formattedWaitTime,
        target_order: targetOrder,
        anonymized_active_queue: anonymizedQueueList,
      });
    }

    // 5. PUBLIC / ANONYMOUS QUEUE SUMMARY MODE
    const printingJobs = activeOrders.filter((o) => o.status === 'PRINTING');
    const queuedJobs = activeOrders.filter((o) => o.status === 'QUEUED');

    return NextResponse.json({
      success: true,
      mode: 'PUBLIC_SUMMARY',
      summary: {
        total_active_jobs: activeOrders.length,
        currently_printing_count: printingJobs.length,
        queued_count: queuedJobs.length,
        active_printers_count: printers.length,
        estimated_wait_time_for_new_order: queueState.formattedWaitTime,
        next_available_printer: queueState.targetPrinterName,
      },
      printer_queues: queueState.printerQueues,
      anonymized_active_queue: anonymizedQueueList,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown queue tracking error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function getStatusDescription(status: string): string {
  switch (status) {
    case 'PENDING_ADMIN_APPROVAL':
      return 'Order is pending manual review by VajraX lab admins.';
    case 'AWAITING_PAYMENT':
      return 'Order is approved and awaiting customer payment before joining the print queue.';
    case 'COMPLETED':
      return 'Order print completed! STL file has been erased for privacy.';
    case 'DELIVERED':
      return 'Order delivered! Thank you for 3D printing with VajraX.';
    case 'CANCELLED':
      return 'Order has been cancelled.';
    default:
      return 'Order status update pending.';
  }
}
