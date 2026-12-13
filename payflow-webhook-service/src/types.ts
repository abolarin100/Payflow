export type PayFlowEventType =
  | 'payment.created'
  | 'payment.updated'
  | 'payment.captured'
  | 'payment.refunded'
  | 'payment.failed';

export interface PayFlowPayment {
  id: string;
  object: 'payment';
  amount: number;
  amount_refunded: number;
  currency: string;
  status: string;
  version: number;
  reference: string;
  customer: { name: string; email: string };
}

export interface PayFlowEvent {
  id: string;
  object: 'event';
  api_version: string;
  type: PayFlowEventType;
  created: number;
  data: { object: PayFlowPayment };
}
