import { addGrievanceRule } from './griveance.rules';
import { RequestHandler } from 'express';
import { modelValidations } from '../validation';

export const addGrievanceValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addGrievanceRule, res, next);
};
