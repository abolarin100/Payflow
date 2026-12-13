import { Router } from 'express';
import { verifySignature } from '../middleware/verifySignature';
import { handlePaymentEvent } from '../handlers/paymentWebhook';

export const webhookRouter = Router();

webhookRouter.post('/payflow', verifySignature, handlePaymentEvent);
