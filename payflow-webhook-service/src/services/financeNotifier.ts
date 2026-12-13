import { PayFlowEvent } from '../types';

/**
 * Posts a booking summary to the finance-events service.
 * Local stand-in: simulates the call with the latency we see in production (40-250 ms).
 */
export async function notifyFinance(event: PayFlowEvent): Promise<void> {
  const latencyMs = 40 + Math.floor(Math.random() * 210);
  await new Promise((resolve) => setTimeout(resolve, latencyMs));
  if (process.env.LOG_FINANCE_NOTIFY === '1') {
    console.log(`finance notified: ${event.type} ${event.data.object.id}`);
  }
}
