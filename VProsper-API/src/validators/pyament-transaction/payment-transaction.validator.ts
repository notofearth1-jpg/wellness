import { RequestHandler } from 'express';
import modelValidator from '../model.validator';
import { generateTrainerPayoutRules } from './payment-transaction.rules';

export const generateTrainerPayoutValidator: RequestHandler = async (req, res, next) => {
  return await modelValidator(req, res, next, generateTrainerPayoutRules);
};
