import { Order, Printer } from './supabase/types';

export const HUMAN_SWAP_BUFFER_SECONDS = 15 * 60; // 15 Minutes cooling & build plate swap buffer

export interface PrinterQueueState {
  printerId: number;
  printerName: string;
  isActive: boolean;
  currentAvailableTime: Date; // Timestamp when printer becomes free for next job
  assignedJobsCount: number;
  totalQueueDurationSeconds: number;
}

export interface QueueCalculationResult {
  targetPrinterId: number;
  targetPrinterName: string;
  estimatedStartTime: Date; // Exact ISO timestamp when job will start
  waitTimeSeconds: number;
  formattedWaitTime: string; // Human-readable string e.g. "1h 45m"
  queuePosition: number; // e.g., 1 = next immediately, 4 = 4th in line
  printerQueues: PrinterQueueState[];
}

/**
 * Calculates print queue load distribution and estimated start time for a new or existing order.
 * 
 * @param printers List of active printers (default 3 Bambu Lab printers)
 * @param activeOrders List of orders with status 'PRINTING' or 'QUEUED' sorted by created_at ASC
 * @param newPrintTimeSeconds Duration of the new print job in seconds
 * @param referenceTime Optional reference date (defaults to current Date.now())
 */
export function calculateQueueWaitTime(
  printers: Printer[],
  activeOrders: Partial<Order>[],
  newPrintTimeSeconds: number,
  referenceTime: Date = new Date()
): QueueCalculationResult {
  const activePrinters = printers.filter((p) => p.is_active);

  if (activePrinters.length === 0) {
    throw new Error('No active printers available in fleet.');
  }

  // 1. Initialize queue state for each active printer
  const printerStates: Map<number, PrinterQueueState> = new Map();
  for (const printer of activePrinters) {
    printerStates.set(printer.id, {
      printerId: printer.id,
      printerName: printer.name,
      isActive: printer.is_active,
      currentAvailableTime: new Date(0), // Initialized to 0 epoch so past job start times compute correctly
      assignedJobsCount: 0,
      totalQueueDurationSeconds: 0,
    });
  }

  // 2. Sort active orders chronologically by created_at
  const sortedOrders = [...activeOrders].sort((a, b) => {
    const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
    return timeA - timeB;
  });

  // 3. Process existing active orders (PRINTING & QUEUED)
  for (const order of sortedOrders) {
    const printDuration = order.estimated_print_time_seconds || 600;
    const totalJobSlotDuration = printDuration + HUMAN_SWAP_BUFFER_SECONDS;

    let targetPrinterId: number;

    if (order.assigned_printer_id && printerStates.has(order.assigned_printer_id)) {
      targetPrinterId = order.assigned_printer_id;
    } else {
      // Greedily find printer with earliest available timestamp
      targetPrinterId = getEarliestPrinterId(printerStates);
    }

    const state = printerStates.get(targetPrinterId)!;

    // Determine when this job actually started / starts
    const orderCreatedAt = order.created_at ? new Date(order.created_at) : referenceTime;
    const startForThisJob = new Date(
      Math.max(orderCreatedAt.getTime(), state.currentAvailableTime.getTime())
    );

    // Calculate when printer finishes this job + cooling/swap buffer
    const jobFinishTime = new Date(
      startForThisJob.getTime() + totalJobSlotDuration * 1000
    );

    // Advance printer's available time (clamped to at least referenceTime)
    state.currentAvailableTime = new Date(
      Math.max(referenceTime.getTime(), jobFinishTime.getTime())
    );
    state.assignedJobsCount += 1;
    state.totalQueueDurationSeconds += totalJobSlotDuration;
  }

  // 4. Find the printer that finishes its queue earliest for the NEW incoming print
  const bestPrinterId = getEarliestPrinterId(printerStates);
  const bestPrinterState = printerStates.get(bestPrinterId)!;

  const estimatedStartTime = new Date(
    Math.max(referenceTime.getTime(), bestPrinterState.currentAvailableTime.getTime())
  );

  const waitTimeMs = Math.max(0, estimatedStartTime.getTime() - referenceTime.getTime());
  const waitTimeSeconds = Math.round(waitTimeMs / 1000);

  // Queue Position = Number of orders ahead in queue + 1
  const totalOrdersAhead = sortedOrders.length;
  const queuePosition = totalOrdersAhead + 1;

  return {
    targetPrinterId: bestPrinterId,
    targetPrinterName: bestPrinterState.printerName,
    estimatedStartTime,
    waitTimeSeconds,
    formattedWaitTime: formatSecondsToDuration(waitTimeSeconds),
    queuePosition,
    printerQueues: Array.from(printerStates.values()),
  };
}

/**
 * Helper to select the printer ID with the earliest available timestamp
 */
function getEarliestPrinterId(printerStates: Map<number, PrinterQueueState>): number {
  let earliestId = -1;
  let earliestTime = Infinity;

  for (const [id, state] of printerStates.entries()) {
    const timeMs = state.currentAvailableTime.getTime();
    if (timeMs < earliestTime) {
      earliestTime = timeMs;
      earliestId = id;
    }
  }

  return earliestId;
}

/**
 * Formats seconds into human readable format like "0 mins (Immediate)", "45 mins", or "2h 15m"
 */
export function formatSecondsToDuration(totalSeconds: number): string {
  if (totalSeconds <= 60) return 'Immediate (0 mins)';

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (hours === 0) {
    return `${minutes} mins`;
  }
  return `${hours}h ${minutes}m`;
}
