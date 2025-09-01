import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addServiceRules } from './service.rule';

export const addServiceValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addServiceRules, res, next);
};
