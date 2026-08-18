import { NextResponse } from 'next/server';
import { calculateQueueWaitTime } from '@/lib/queue-calculator';
import { createAdminClient } from '@/lib/supabase/admin';
import { Printer } from '@/lib/supabase/types';

// Default 3 Bambu Lab P1S printers if DB is offline/unseeded
const DEFAULT_PRINTERS: Printer[] = [
  { id: 1, name: 'Bambu Lab P1S #1', is_active: true, current_order_id: null },
  { id: 2, name: 'Bambu Lab P1S #2', is_active: true, current_order_id: null },
  { id: 3, name: 'Bambu Lab P1S #3', is_active: true, current_order_id: null },
];

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const printTimeSecondsParam = searchParams.get('printTimeSeconds');
    const newPrintTimeSeconds = printTimeSecondsParam ? parseInt(printTimeSecondsParam, 10) : 3600;

    const supabase = createAdminClient();

    // 1. Query printers from DB or fallback
    const { data: dbPrinters } = await supabase.from('printers').select('*');
    const printers: Printer[] = dbPrinters && dbPrinters.length > 0 ? dbPrinters : DEFAULT_PRINTERS;

    // 2. Query active orders ('PRINTING' and 'QUEUED')
    const { data: activeOrders } = await supabase
      .from('orders')
      .select('*')
      .in('status', ['PRINTING', 'QUEUED'])
      .order('created_at', { ascending: true });

    // 3. Calculate queue position and wait times
    const queueResult = calculateQueueWaitTime(
      printers,
      activeOrders || [],
      newPrintTimeSeconds
    );

    return NextResponse.json({
      success: true,
      data: queueResult,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown queue calculation error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
