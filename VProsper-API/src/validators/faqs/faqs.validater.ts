import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addFaqRules } from './faqs.rule';

export const addFaqsValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addFaqRules, res, next);
};
