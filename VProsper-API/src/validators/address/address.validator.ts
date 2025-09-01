import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addressRules } from './address.rules';

export const addressValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addressRules, res, next);
};
