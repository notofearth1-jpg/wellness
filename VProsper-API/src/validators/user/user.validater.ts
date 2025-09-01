import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { activeInactiveUserRules } from './user.rule';

export const activeInactiveUserValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, activeInactiveUserRules, res, next);
};
