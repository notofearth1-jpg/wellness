import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addSubscriptionRules } from './subscription.rule';

export const addSubscriptionValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addSubscriptionRules, res, next);
};
