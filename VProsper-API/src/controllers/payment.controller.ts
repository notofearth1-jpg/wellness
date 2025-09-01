import { RequestHandler } from 'express';
import { callServiceMethod } from './base.controller';
import { verifyCapturedPayment, verifyCapturedPayout } from '../services/payment.service';

export const verifyCapturedPaymentFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, verifyCapturedPayment(req), 'verifyCapturedPaymentFn');
};

export const verifyCapturedPayoutFn: RequestHandler = (req, res) => {
  callServiceMethod(req, res, verifyCapturedPayout(req), 'verifyCapturedPayoutFn');
};
