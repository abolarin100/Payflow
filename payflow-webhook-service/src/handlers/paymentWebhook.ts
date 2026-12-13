import { Request, Response } from 'express';
import { PayFlowEvent } from '../types';
import * as payments from '../services/paymentService';
import * as ledger from '../services/ledgerService';
import * as eventLog from '../services/webhookEventLog';
import { notifyFinance } from '../services/financeNotifier';

export async function handlePaymentEvent(req: Request, res: Response): Promise<void> {
  const event = req.body as PayFlowEvent;

  try {
    if (await eventLog.alreadyProcessed(event.id)) {
      res.status(200).json({ received: true, duplicate: true });
      return;
    }

    const payment = event.data.object;
    switch (event.type) {
      case 'payment.created':
        await payments.insertPayment(payment);
        break;
      case 'payment.updated':
      case 'payment.failed':
        await payments.updatePayment(payment);
        break;
      case 'payment.captured':
        await payments.updatePayment(payment);
        await ledger.bookCapture(event.id, payment);
        break;
      case 'payment.refunded':
        await payments.updatePayment(payment);
        await ledger.bookRefund(event.id, payment);
        break;
      default:
        console.warn(`ignoring unsupported event type ${String(event.type)}`);
    }

    await notifyFinance(event);
    await eventLog.markProcessed(event.id, event.type);

    res.status(200).json({ received: true });
  } catch (err) {
    console.error(`failed to process event ${event?.id}`, err);
    res.status(500).json({ error: 'processing failed' });
  }
}
