import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addBookingCancellationRules } from './booking-cancellation.rule';

export const addBookingCancellationValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addBookingCancellationRules, res, next);
};
