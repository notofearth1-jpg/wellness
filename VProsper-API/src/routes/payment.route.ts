import { Router } from 'express';
import { verifyCapturedPaymentFn, verifyCapturedPayoutFn } from '../controllers/payment.controller';

export default (app: Router) => {
  app.post('/payment-verification', [], verifyCapturedPaymentFn);
  app.post('/payout-verification', [], verifyCapturedPayoutFn);
};
