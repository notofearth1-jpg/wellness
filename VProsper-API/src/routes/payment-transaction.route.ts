import { Router } from 'express';
import { authentication, authorization } from '../middlewares/authenticate';
import {
  generateTrainerPayoutFn,
  getAllPaymentDueFn,
  getAllTransactionFn,
  getPaymentDueSummaryFn,
  getPayoutHistoryDetailsFn,
  getPayoutHistoryFn,
  getTransactionByIdFn,
} from '../controllers/payment-transaction.controller';
import { decryptPayload } from '../middlewares/decryptPayload';
import { generateTrainerPayoutValidator } from '../validators/pyament-transaction/payment-transaction.validator';

export default (app: Router) => {
  app.get('/payment-transaction', [authentication, authorization], getAllTransactionFn);
  app.get('/payment-transaction/:id', [authentication, authorization], getTransactionByIdFn);
  app.get('/payment-due', [authentication, authorization], getAllPaymentDueFn);
  app.get(
    '/payment-due-summary/:trainer_id',
    [authentication, authorization],
    getPaymentDueSummaryFn
  );
  app.post(
    '/generate-trainer-payout',
    [authentication, authorization, decryptPayload, generateTrainerPayoutValidator],
    generateTrainerPayoutFn
  );
  app.get('/payout-history', [authentication, authorization], getPayoutHistoryFn);
  app.get('/payout-history/:rsh_id', [authentication, authorization], getPayoutHistoryDetailsFn);
};
