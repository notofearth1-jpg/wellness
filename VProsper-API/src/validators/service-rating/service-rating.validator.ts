import { RequestHandler } from 'express';
import { modelValidations } from '../validation';
import { addServiceRatingsRule } from './service-rating.rule';

export const addServiceRatingValidator: RequestHandler = (req, res, next) => {
  modelValidations(req.body, addServiceRatingsRule, res, next);
};